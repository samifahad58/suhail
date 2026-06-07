"""
Migration: Update RiskLibrary schema to match Excel file columns.

Safe version: checks column existence before renaming (handles partial
previous runs where some columns may have already been renamed).

Backend support:
  - MySQL     → executes MySQL-flavoured ALTER TABLE CHANGE COLUMN
  - Postgres  → executes Postgres-flavoured ALTER TABLE RENAME COLUMN
  - SQLite    → no raw SQL; the SeparateDatabaseAndState block below
                updates Django's model state, and the next schema-editor
                migration triggers SQLite's full-table rebuild which
                materialises the renamed columns from state.
"""

from django.db import migrations


def _col_exists_mysql(cursor, table, column):
    cursor.execute(
        """
        SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME   = %s
          AND COLUMN_NAME  = %s
        """,
        [table, column],
    )
    return cursor.fetchone()[0] > 0


def _col_exists_postgres(cursor, table, column):
    cursor.execute(
        """
        SELECT COUNT(*) FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name   = %s
          AND column_name  = %s
        """,
        [table, column],
    )
    return cursor.fetchone()[0] > 0


def _forwards_mysql(cursor):
    if _col_exists_mysql(cursor, 'risk_library', 'category'):
        cursor.execute(
            "ALTER TABLE `risk_library` CHANGE COLUMN `category` `risk_taxonomy` varchar(255) NULL;"
        )
    if _col_exists_mysql(cursor, 'risk_library', 'risk_title'):
        cursor.execute(
            "ALTER TABLE `risk_library` CHANGE COLUMN `risk_title` `tactical_risk` varchar(255) NULL;"
        )
    if _col_exists_mysql(cursor, 'risk_library', 'scenario'):
        cursor.execute(
            "ALTER TABLE `risk_library` CHANGE COLUMN `scenario` `risk_scenario` longtext NULL;"
        )
    if _col_exists_mysql(cursor, 'risk_library', 'suggested_control'):
        cursor.execute("ALTER TABLE `risk_library` DROP COLUMN `suggested_control`;")
    if _col_exists_mysql(cursor, 'risk_library', 'threat'):
        cursor.execute("ALTER TABLE `risk_library` DROP COLUMN `threat`;")


def _forwards_postgres(cursor):
    # Postgres RENAME COLUMN keeps the existing type; the target max_length
    # on risk_taxonomy / tactical_risk is 255 which matches the original
    # columns in 0001_initial (max_length=100 / 255 / 255), so no explicit
    # TYPE cast is required. scenario was TextField → unchanged.
    if _col_exists_postgres(cursor, 'risk_library', 'category'):
        cursor.execute(
            'ALTER TABLE "risk_library" RENAME COLUMN "category" TO "risk_taxonomy";'
        )
        # category was varchar(100) in 0001_initial; bump to 255 to match the model
        cursor.execute(
            'ALTER TABLE "risk_library" ALTER COLUMN "risk_taxonomy" TYPE varchar(255);'
        )
    if _col_exists_postgres(cursor, 'risk_library', 'risk_title'):
        cursor.execute(
            'ALTER TABLE "risk_library" RENAME COLUMN "risk_title" TO "tactical_risk";'
        )
    if _col_exists_postgres(cursor, 'risk_library', 'scenario'):
        cursor.execute(
            'ALTER TABLE "risk_library" RENAME COLUMN "scenario" TO "risk_scenario";'
        )
    if _col_exists_postgres(cursor, 'risk_library', 'suggested_control'):
        cursor.execute('ALTER TABLE "risk_library" DROP COLUMN "suggested_control";')
    if _col_exists_postgres(cursor, 'risk_library', 'threat'):
        cursor.execute('ALTER TABLE "risk_library" DROP COLUMN "threat";')


def forwards(apps, schema_editor):
    vendor = schema_editor.connection.vendor
    with schema_editor.connection.cursor() as cursor:
        if vendor == 'mysql':
            _forwards_mysql(cursor)
        elif vendor == 'postgresql':
            _forwards_postgres(cursor)
        # SQLite / other: rely on the SeparateDatabaseAndState state_operations
        # below; the next schema-editor migration triggers a full table rebuild
        # that materialises the renamed columns.


def _backwards_mysql(cursor):
    if _col_exists_mysql(cursor, 'risk_library', 'risk_taxonomy'):
        cursor.execute(
            "ALTER TABLE `risk_library` CHANGE COLUMN `risk_taxonomy` `category` varchar(100) NULL;"
        )
    if _col_exists_mysql(cursor, 'risk_library', 'tactical_risk'):
        cursor.execute(
            "ALTER TABLE `risk_library` CHANGE COLUMN `tactical_risk` `risk_title` varchar(255) NULL;"
        )
    if _col_exists_mysql(cursor, 'risk_library', 'risk_scenario'):
        cursor.execute(
            "ALTER TABLE `risk_library` CHANGE COLUMN `risk_scenario` `scenario` longtext NULL;"
        )


def _backwards_postgres(cursor):
    if _col_exists_postgres(cursor, 'risk_library', 'risk_taxonomy'):
        cursor.execute(
            'ALTER TABLE "risk_library" RENAME COLUMN "risk_taxonomy" TO "category";'
        )
        cursor.execute(
            'ALTER TABLE "risk_library" ALTER COLUMN "category" TYPE varchar(100);'
        )
    if _col_exists_postgres(cursor, 'risk_library', 'tactical_risk'):
        cursor.execute(
            'ALTER TABLE "risk_library" RENAME COLUMN "tactical_risk" TO "risk_title";'
        )
    if _col_exists_postgres(cursor, 'risk_library', 'risk_scenario'):
        cursor.execute(
            'ALTER TABLE "risk_library" RENAME COLUMN "risk_scenario" TO "scenario";'
        )


def backwards(apps, schema_editor):
    vendor = schema_editor.connection.vendor
    with schema_editor.connection.cursor() as cursor:
        if vendor == 'mysql':
            _backwards_mysql(cursor)
        elif vendor == 'postgresql':
            _backwards_postgres(cursor)


class Migration(migrations.Migration):

    dependencies = [
        ('risks', '0005_alter_riskregister_library_reference'),
    ]

    operations = [
        migrations.RunPython(forwards, backwards),

        migrations.SeparateDatabaseAndState(
            database_operations=[],
            state_operations=[
                migrations.RenameField(
                    model_name='risklibrary',
                    old_name='category',
                    new_name='risk_taxonomy',
                ),
                migrations.RenameField(
                    model_name='risklibrary',
                    old_name='risk_title',
                    new_name='tactical_risk',
                ),
                migrations.RenameField(
                    model_name='risklibrary',
                    old_name='scenario',
                    new_name='risk_scenario',
                ),
                migrations.RemoveField(
                    model_name='risklibrary',
                    name='suggested_control',
                ),
                migrations.RemoveField(
                    model_name='risklibrary',
                    name='threat',
                ),
            ],
        ),
    ]
