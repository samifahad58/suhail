from django.core.management.base import BaseCommand
from risks.models import RiskLibrary
import openpyxl
import os

class Command(BaseCommand):
    help = 'Import Risk Library data from Excel (.xlsx) file'

    def add_arguments(self, parser):
        parser.add_argument('file_path', type=str, help='Path to Excel file to import')

    def handle(self, *args, **options):
        file_path = options['file_path']
        
        if not os.path.exists(file_path):
            self.stdout.write(self.style.ERROR(f'File not found: {file_path}'))
            return

        # Delete all existing RiskLibrary entries
        deleted_count = RiskLibrary.objects.all().delete()[0]
        self.stdout.write(self.style.WARNING(f'Deleted {deleted_count} existing RiskLibrary entries'))

        # Read and import Excel data
        imported_count = 0
        last_category = None

        try:
            # Load workbook and select first sheet
            workbook = openpyxl.load_workbook(file_path)
            sheet = workbook.active
            
            self.stdout.write(f'📋 Reading from sheet: {sheet.title}')
            self.stdout.write(f'📊 Sheet dimensions: {sheet.dimensions}')
            
            # Start reading from row 4 (headers are on row 3)
            for row_num, row in enumerate(sheet.iter_rows(min_row=4, values_only=True), start=4):
                if len(row) < 4:  # Ensure we have all required columns
                    continue
                    
                # Extract data from columns (A=1, B=2, C=3, D=4)
                risk_taxonomy = str(row[0]).strip() if row[0] and str(row[0]).strip() != 'None' else None
                tactical_risks = str(row[1]).strip() if row[1] and str(row[1]).strip() != 'None' else None
                vulnerability = str(row[2]).strip() if row[2] and str(row[2]).strip() != 'None' else None
                risk_scenario = str(row[3]).strip() if row[3] and str(row[3]).strip() != 'None' else None

                # Forward fill logic for empty taxonomy cells
                if risk_taxonomy and risk_taxonomy != '':
                    last_category = risk_taxonomy
                elif last_category:
                    risk_taxonomy = last_category

                # Only import if we have a tactical risk (risk_title)
                if tactical_risks and tactical_risks != '':
                    RiskLibrary.objects.create(
                        category=risk_taxonomy or '',
                        risk_title=tactical_risks,
                        vulnerability=vulnerability or '',
                        scenario=risk_scenario or '',
                        suggested_control='ECC-1-1-2'  # Default value as requested
                    )
                    imported_count += 1
                    self.stdout.write(f'✅ Row {row_num}: {tactical_risks[:50]}...')

        except Exception as e:
            self.stdout.write(self.style.ERROR(f'Error during import: {str(e)}'))
            return

        self.stdout.write(
            self.style.SUCCESS(
                f'🎉 Successfully imported {imported_count} Risk Library items from Excel file!'
            )
        )
