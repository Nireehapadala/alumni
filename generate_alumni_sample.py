"""
generate_alumni_sample.py — Generate sample alumni Excel data
Creates 100 realistic alumni records for testing the alumni management system
"""
import pandas as pd
import random
from datetime import datetime

# Sample data pools
FIRST_NAMES = [
    "Rahul", "Priya", "Amit", "Sneha", "Vikram", "Anjali", "Rohit", "Kavita",
    "Arjun", "Divya", "Karan", "Neha", "Raj", "Pooja", "Vivek", "Swati",
    "Aakash", "Meera", "Suresh", "Anita", "Manish", "Rashmi", "Deepak", "Shweta",
    "Nikhil", "Kirti", "Vikas", "Rashmi", "Pankaj", "Sunita", "Ajay", "Rekha"
]

LAST_NAMES = [
    "Sharma", "Patel", "Kumar", "Singh", "Reddy", "Gupta", "Jain", "Agarwal",
    "Mishra", "Verma", "Chopra", "Malhotra", "Kapoor", "Bansal", "Choudhary",
    "Joshi", "Pillai", "Nair", "Menon", "Iyer", "Shah", "Mehta", "Desai"
]

COMPANIES = [
    "TCS", "Infosys", "Wipro", "HCL Technologies", "Tech Mahindra", "Oracle",
    "Microsoft", "Google", "Amazon", "IBM", "Accenture", "Capgemini",
    "Deloitte", "KPMG", "EY", "PwC", "Reliance Industries", "Tata Group",
    "Aditya Birla Group", "HDFC Bank", "ICICI Bank", "SBI", "Larsen & Toubro",
    "Mahindra & Mahindra", "Bajaj Auto", "Hero MotoCorp", "Maruti Suzuki",
    "Sun Pharma", "Dr. Reddy's", "Cipla", "Biocon", "Flipkart", "Paytm",
    "PhonePe", "Zomato", "Swiggy", "Ola", "Uber", "BYJU'S", "Unacademy"
]

JOB_ROLES = [
    "Software Engineer", "Senior Software Engineer", "Tech Lead", "Project Manager",
    "Product Manager", "Data Scientist", "Business Analyst", "Consultant",
    "Senior Consultant", "Manager", "Senior Manager", "Director", "VP",
    "Software Developer", "Full Stack Developer", "Backend Developer",
    "Frontend Developer", "DevOps Engineer", "Cloud Engineer", "Solutions Architect",
    "System Analyst", "Quality Engineer", "Testing Engineer", "Network Engineer",
    "Database Administrator", "Security Analyst", "Financial Analyst",
    "Marketing Manager", "HR Manager", "Operations Manager", "Sales Manager"
]

def generate_email(name, batch):
    """Generate email based on name and batch"""
    name_parts = name.lower().split()
    if len(name_parts) >= 2:
        email_base = f"{name_parts[0]}.{name_parts[1]}"
    else:
        email_base = name_parts[0]
    
    # Add batch year to make unique
    batch_year = batch.split('-')[0]
    return f"{email_base}{batch_year}@gmail.com"

def generate_phone():
    """Generate Indian mobile number"""
    return f"+91-{random.randint(6000000000, 9999999999)}"

def generate_batch():
    """Generate batch year in format YYYY-YY"""
    start_year = random.randint(2010, 2020)
    end_year = start_year + 4
    return f"{start_year}-{str(end_year)[2:]}"

def generate_alumni_records(count=100):
    """Generate list of alumni records"""
    records = []
    
    for i in range(count):
        name = f"{random.choice(FIRST_NAMES)} {random.choice(LAST_NAMES)}"
        batch = generate_batch()
        email = generate_email(name, batch)
        phone = generate_phone()
        company = random.choice(COMPANIES)
        job_role = random.choice(JOB_ROLES)
        
        records.append({
            'Name': name,
            'Batch': batch,
            'Email': email,
            'Phone': phone,
            'Company': company,
            'Job Role': job_role
        })
    
    return records

def main():
    """Main function to generate and save Excel file"""
    print("Generating 100 sample alumni records...")
    
    # Generate records
    alumni_records = generate_alumni_records(100)
    
    # Create DataFrame
    df = pd.DataFrame(alumni_records)
    
    # Save to Excel
    output_file = "sample_alumni_data.xlsx"
    df.to_excel(output_file, index=False, engine='openpyxl')
    
    print(f"✅ Successfully generated {len(alumni_records)} alumni records")
    print(f"📁 File saved as: {output_file}")
    print(f"📊 Columns: {', '.join(df.columns)}")
    
    # Display first few records as preview
    print("\n📋 Preview of generated data:")
    print(df.head().to_string(index=False))
    
    return output_file

if __name__ == "__main__":
    main()
