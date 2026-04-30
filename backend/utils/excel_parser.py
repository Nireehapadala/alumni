"""
utils/excel_parser.py — Parse uploaded Excel files into alumni records
Expected columns: Name, Batch, Email, Phone, Company, Job Role
Column names are case-insensitive and whitespace-tolerant.
"""
import pandas as pd


COLUMN_MAP = {
    'name': 'name',
    'batch': 'batch',
    'email': 'email',
    'phone': 'phone',
    'mobile': 'phone',
    'company': 'company',
    'organisation': 'company',
    'organization': 'company',
    'job role': 'job_role',
    'jobrole': 'job_role',
    'designation': 'job_role',
    'role': 'job_role',
}


def parse_alumni_excel(file_stream):
    """
    Parse an Excel or CSV file stream.
    Returns (list_of_dicts, error_string_or_None)
    """
    try:
        # Support both .xlsx and .csv
        try:
            df = pd.read_excel(file_stream)
        except Exception:
            file_stream.seek(0)
            df = pd.read_csv(file_stream)

        # Normalize column names
        df.columns = [str(c).strip().lower() for c in df.columns]

        # Map to standard field names
        rename = {}
        for col in df.columns:
            if col in COLUMN_MAP:
                rename[col] = COLUMN_MAP[col]
        df = df.rename(columns=rename)

        if 'name' not in df.columns:
            return [], "Missing required column: 'Name'"

        records = []
        for _, row in df.iterrows():
            record = {
                'name': str(row.get('name', '')).strip(),
                'batch': str(row.get('batch', '')).strip(),
                'email': str(row.get('email', '')).strip(),
                'phone': str(row.get('phone', '')).strip(),
                'company': str(row.get('company', '')).strip(),
                'job_role': str(row.get('job_role', '')).strip(),
            }
            # Skip completely empty rows
            if not record['name'] or record['name'].lower() == 'nan':
                continue
            # Clean up 'nan' strings from pandas
            for key in record:
                if record[key].lower() == 'nan':
                    record[key] = ''
            records.append(record)

        return records, None

    except Exception as e:
        return [], f"Failed to parse file: {str(e)}"