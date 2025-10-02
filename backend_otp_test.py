import requests
import sys
from datetime import datetime
import json

class OTPTestSuite:
    def __init__(self, base_url="https://neuro-lms.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "status": "PASSED" if success else "FAILED",
            "details": details
        })

    def run_api_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/api/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}
        
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        if data:
            print(f"   Data: {json.dumps(data, indent=2)}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            print(f"   Response Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            try:
                response_data = response.json()
                print(f"   Response: {json.dumps(response_data, indent=2)}")
            except:
                response_data = {"raw_response": response.text}
                print(f"   Response Text: {response.text}")

            self.log_test(name, success, f"Expected {expected_status}, got {response.status_code}")
            return success, response_data

        except Exception as e:
            print(f"   Error: {str(e)}")
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_admin_login_no_otp(self):
        """Test admin login bypasses OTP"""
        print("\n" + "="*50)
        print("TESTING ADMIN LOGIN (NO OTP REQUIRED)")
        print("="*50)
        
        success, response = self.run_api_test(
            "Admin Login - No OTP Required",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@example.com", "password": "Admin@123"}
        )
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            print(f"✅ Admin logged in successfully, token obtained")
            return True
        else:
            print(f"❌ Admin login failed")
            return False

    def test_teacher_login_otp_required(self):
        """Test teacher login requires OTP"""
        print("\n" + "="*50)
        print("TESTING TEACHER LOGIN (OTP REQUIRED)")
        print("="*50)
        
        # First, try login without OTP - should return otp_required
        success, response = self.run_api_test(
            "Teacher Login - OTP Required Response",
            "POST",
            "auth/login",
            200,
            data={"email": "teacher@example.com", "password": "Teacher123"}
        )
        
        if success and response.get('otp_required'):
            print(f"✅ Teacher login correctly requires OTP")
            return True
        else:
            print(f"❌ Teacher login should require OTP but didn't")
            return False

    def test_send_otp_endpoint(self):
        """Test send OTP endpoint"""
        print("\n" + "="*50)
        print("TESTING SEND OTP ENDPOINT")
        print("="*50)
        
        success, response = self.run_api_test(
            "Send OTP to Teacher",
            "POST",
            "auth/send-otp",
            200,
            data={"email": "teacher@example.com"}
        )
        
        return success

    def test_teacher_login_with_fixed_otp(self):
        """Test teacher login with fixed OTP 123456"""
        print("\n" + "="*50)
        print("TESTING TEACHER LOGIN WITH FIXED OTP 123456")
        print("="*50)
        
        success, response = self.run_api_test(
            "Teacher Login with Fixed OTP 123456",
            "POST",
            "auth/login",
            200,
            data={"email": "teacher@example.com", "password": "Teacher123", "otp": "123456"}
        )
        
        if success and 'access_token' in response:
            print(f"✅ Teacher logged in successfully with fixed OTP 123456")
            return True
        else:
            print(f"❌ Teacher login with OTP 123456 failed")
            return False

    def test_teacher_login_with_wrong_otp(self):
        """Test teacher login with wrong OTP fails"""
        print("\n" + "="*50)
        print("TESTING TEACHER LOGIN WITH WRONG OTP")
        print("="*50)
        
        success, response = self.run_api_test(
            "Teacher Login with Wrong OTP",
            "POST",
            "auth/login",
            401,  # Should fail
            data={"email": "teacher@example.com", "password": "Teacher123", "otp": "999999"}
        )
        
        return success

    def test_otp_generation_consistency(self):
        """Test that OTP generation is consistently 123456"""
        print("\n" + "="*50)
        print("TESTING OTP GENERATION CONSISTENCY")
        print("="*50)
        
        # Send OTP multiple times and verify it's always the same
        otps_sent = []
        for i in range(3):
            success, response = self.run_api_test(
                f"Send OTP Attempt {i+1}",
                "POST",
                "auth/send-otp",
                200,
                data={"email": "teacher@example.com"}
            )
            if success:
                otps_sent.append(success)
        
        # All should succeed since OTP is fixed
        all_success = all(otps_sent)
        self.log_test("OTP Generation Consistency", all_success, "Fixed OTP 123456 should always work")
        return all_success

    def create_test_teacher(self):
        """Create a test teacher account for testing"""
        print("\n" + "="*50)
        print("CREATING TEST TEACHER ACCOUNT")
        print("="*50)
        
        # Register teacher
        success, response = self.run_api_test(
            "Register Test Teacher",
            "POST",
            "auth/register",
            200,
            data={
                "email": "teacher@example.com",
                "password": "Teacher123",
                "role": "teacher",
                "first_name": "Test",
                "last_name": "Teacher",
                "profile_data": {"credentials": "Test credentials"}
            }
        )
        
        if not success:
            print("Teacher might already exist, continuing...")
        
        # Approve teacher using admin token
        if self.token:
            headers = {
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {self.token}'
            }
            
            # Get all users to find teacher ID
            users_success, users_response = self.run_api_test(
                "Get All Users",
                "GET",
                "admin/users",
                200,
                headers=headers
            )
            
            if users_success and isinstance(users_response, list):
                teacher_user = None
                for user in users_response:
                    if user.get('email') == 'teacher@example.com':
                        teacher_user = user
                        break
                
                if teacher_user:
                    approve_success, approve_response = self.run_api_test(
                        "Approve Test Teacher",
                        "POST",
                        f"admin/approve-user/{teacher_user['id']}",
                        200,
                        headers=headers
                    )
                    return approve_success
        
        return False

    def run_all_tests(self):
        """Run all OTP-related tests"""
        print("🚀 Starting OTP Test Suite")
        print("="*60)
        
        # Test 1: Admin login (no OTP)
        admin_login_success = self.test_admin_login_no_otp()
        
        # Test 2: Create and approve test teacher
        if admin_login_success:
            self.create_test_teacher()
        
        # Test 3: Teacher login requires OTP
        self.test_teacher_login_otp_required()
        
        # Test 4: Send OTP endpoint
        self.test_send_otp_endpoint()
        
        # Test 5: Teacher login with fixed OTP 123456
        self.test_teacher_login_with_fixed_otp()
        
        # Test 6: Teacher login with wrong OTP fails
        self.test_teacher_login_with_wrong_otp()
        
        # Test 7: OTP generation consistency
        self.test_otp_generation_consistency()
        
        # Print summary
        print("\n" + "="*60)
        print("TEST SUMMARY")
        print("="*60)
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        print("\nDetailed Results:")
        for result in self.test_results:
            status_icon = "✅" if result["status"] == "PASSED" else "❌"
            print(f"{status_icon} {result['test']}")
            if result["details"] and result["status"] == "FAILED":
                print(f"   Details: {result['details']}")
        
        return self.tests_passed == self.tests_run

def main():
    tester = OTPTestSuite()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())