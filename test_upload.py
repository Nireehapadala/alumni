"""
test_upload.py - Test the Excel upload functionality
"""
import requests

def test_upload():
    # Test login first
    login_data = {'email': 'admin@example.com', 'password': 'admin123'}
    
    try:
        # Login
        login_response = requests.post('http://localhost:5000/api/auth/login', json=login_data)
        print(f"Login status: {login_response.status_code}")
        
        if login_response.status_code != 200:
            print(f"Login failed: {login_response.text}")
            return
            
        token = login_response.json().get('token')
        print(f"Got token: {token[:20] if token else 'None'}...")
        
        # Test upload
        with open('sample_alumni_data.xlsx', 'rb') as f:
            files = {'file': ('test.xlsx', f, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')}
            headers = {'Authorization': f'Bearer {token}'}
            
            upload_response = requests.post('http://localhost:5000/api/alumni/upload', files=files, headers=headers)
            print(f"Upload status: {upload_response.status_code}")
            print(f"Upload response: {upload_response.text}")
            
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_upload()
