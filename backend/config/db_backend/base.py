"""
Custom MySQL/MariaDB database backend for Django 5+.
Disables RETURNING clause which MariaDB does not support.
"""
from django.db.backends.mysql.base import DatabaseWrapper as MysqlDatabaseWrapper
from django.db.backends.mysql.features import DatabaseFeatures as MysqlDatabaseFeatures


class DatabaseFeatures(MysqlDatabaseFeatures):
    # MariaDB does not support the RETURNING clause used by Django 5+
    can_return_id_from_insert = False
    can_return_rows_from_bulk_insert = False


class DatabaseWrapper(MysqlDatabaseWrapper):
    features_class = DatabaseFeatures
