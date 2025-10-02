import requests
import sys
from datetime import datetime
import json

class AuthImprovementsTester:
    def __init__(self, base_url="https://neuro-lms.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)

            success = response.status_code == expected_status
            result = {
                "test_name": name,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": response.status_code,
                "success": success,
                "response_data": response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
            }
            
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                print(f"Response: {result['response_data']}")

            self.test_results.append(result)
            return success, result['response_data']

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            result = {
                "test_name": name,
                "endpoint": endpoint,
                "expected_status": expected_status,
                "actual_status": "ERROR",
                "success": False,
                "error": str(e)
            }
            self.test_results.append(result)
            return False, {}

    def test_admin_login_no_otp(self):
        """Test that admin can login without OTP"""
        print("\n🔐 Testing Admin Login (No OTP Required)...")
        success, response = self.run_test(
            "Admin Login - Direct Access",
            "POST",
            "api/auth/login",
            200,
            data={"email": "admin@example.com", "password": "Admin@123"}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"✅ Admin logged in successfully without OTP")
            print(f"User role: {response.get('user', {}).get('role', 'Unknown')}")
            return True
        elif success and response.get('otp_required'):
            print(f"❌ Admin login still requires OTP - this should be fixed")
            return False
        return False

    def test_non_admin_requires_otp(self):
        """Test that non-admin users still require OTP"""
        print("\n🔐 Testing Non-Admin User OTP Requirement...")
        
        # First try to login without OTP
        success, response = self.run_test(
            "Teacher Login - Should Require OTP",
            "POST",
            "api/auth/login",
            200,
            data={"email": "teacher@example.com", "password": "Teacher123"}
        )
        
        if success and response.get('otp_required'):
            print(f"✅ Non-admin user correctly requires OTP")
            return True
        elif success and 'access_token' in response:
            print(f"❌ Non-admin user logged in without OTP - this should require OTP")
            return False
        else:
            print(f"⚠️ Teacher account may not exist or credentials invalid")
            return False

    def test_user_registration(self):
        """Test user registration endpoint"""
        print("\n📝 Testing User Registration...")
        
        test_email = f"test_teacher_{datetime.now().strftime('%H%M%S')}@example.com"
        success, response = self.run_test(
            "User Registration - Teacher",
            "POST",
            "api/auth/register",
            200,
            data={
                "email": test_email,
                "password": "TestPass123!",
                "role": "teacher",
                "first_name": "Test",
                "last_name": "Teacher",
                "profile_data": {
                    "credentials": "Test credentials",
                    "specialization": "Autism education"
                }
            }
        )
        
        return success

    def test_otp_send_endpoint(self):
        """Test OTP sending endpoint"""
        print("\n📧 Testing OTP Send Endpoint...")
        
        success, response = self.run_test(
            "Send OTP - Admin (should work)",
            "POST",
            "api/auth/send-otp",
            200,
            data={"email": "admin@example.com"}
        )
        
        return success

    def test_protected_endpoints(self):
        """Test protected endpoints with admin token"""
        if not self.token:
            print("⚠️ No token available, skipping protected endpoint tests")
            return False
            
        print("\n🔒 Testing Protected Endpoints...")
        
        # Test /users/me
        success1, _ = self.run_test(
            "Get Current User Info",
            "GET",
            "api/users/me",
            200
        )
        
        # Test admin endpoints
        success2, _ = self.run_test(
            "Get All Users (Admin)",
            "GET",
            "api/admin/users",
            200
        )
        
        return success1 and success2

    def save_results(self):
        """Save test results to file"""
        results = {
            "timestamp": datetime.now().isoformat(),
            "total_tests": self.tests_run,
            "passed_tests": self.tests_passed,
            "success_rate": f"{(self.tests_passed/self.tests_run)*100:.1f}%" if self.tests_run > 0 else "0%",
            "test_details": self.test_results
        }
        
        with open('/app/auth_improvements_test_results.json', 'w') as f:
            json.dump(results, f, indent=2)
        
        print(f"\n📊 Test results saved to /app/auth_improvements_test_results.json")

def main():
    print("🚀 Starting Authentication Improvements Testing...")
    tester = AuthImprovementsTester()
    
    # Test admin login without OTP
    admin_login_success = tester.test_admin_login_no_otp()
    
    # Test non-admin OTP requirement
    non_admin_otp_success = tester.test_non_admin_requires_otp()
    
    # Test user registration
    registration_success = tester.test_user_registration()
    
    # Test OTP endpoint
    otp_success = tester.test_otp_send_endpoint()
    
    # Test protected endpoints (if admin login worked)
    protected_success = tester.test_protected_endpoints()
    
    # Save results
    tester.save_results()
    
    # Print summary
    print(f"\n📊 Authentication Improvements Test Summary:")
    print(f"Total tests: {tester.tests_run}")
    print(f"Passed: {tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    print(f"\n🔍 Key Feature Tests:")
    print(f"✅ Admin login without OTP: {'PASS' if admin_login_success else 'FAIL'}")
    print(f"✅ Non-admin requires OTP: {'PASS' if non_admin_otp_success else 'FAIL'}")
    print(f"✅ User registration: {'PASS' if registration_success else 'FAIL'}")
    print(f"✅ OTP endpoint: {'PASS' if otp_success else 'FAIL'}")
    print(f"✅ Protected endpoints: {'PASS' if protected_success else 'FAIL'}")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())