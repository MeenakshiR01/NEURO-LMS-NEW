import requests
import sys
import json
from datetime import datetime

class TargetedAPITester:
    def __init__(self, base_url="https://neuro-lms.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.test_user_id = None
        self.tests_run = 0
        self.tests_passed = 0

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json()
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.json()}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login_direct(self):
        """Test admin login directly (admin should skip OTP)"""
        print("\n=== TESTING ADMIN LOGIN (DIRECT) ===")
        success, response = self.run_test(
            "Admin Login (Direct)",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@example.com", "password": "Admin@123"}
        )
        
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            print(f"   Admin token obtained: {self.admin_token[:20]}...")
            return True
        elif success and response.get('otp_required'):
            print("   ⚠️ Admin login requires OTP (unexpected)")
            return False
        return False

    def test_otp_flow(self):
        """Test OTP sending functionality"""
        print("\n=== TESTING OTP FLOW ===")
        
        # First create a test user
        success, _ = self.run_test(
            "Create Test User for OTP",
            "POST",
            "auth/register",
            200,
            data={
                "email": "testuser@example.com",
                "password": "TestPass123",
                "role": "parent",
                "first_name": "Test",
                "last_name": "User",
                "profile_data": {"phone": "123-456-7890"}
            }
        )
        
        if not success:
            print("   ⚠️ Could not create test user")
            return False
        
        # Approve the user first (need admin token)
        if self.admin_token:
            # Get all users to find the test user
            success, users = self.run_test(
                "Get Users for OTP Test",
                "GET",
                "admin/users",
                200,
                headers={'Authorization': f'Bearer {self.admin_token}'}
            )
            
            if success:
                test_user = None
                for user in users:
                    if user.get('email') == 'testuser@example.com':
                        test_user = user
                        break
                
                if test_user:
                    # Approve the user
                    success, _ = self.run_test(
                        "Approve Test User",
                        "POST",
                        f"admin/approve-user/{test_user['id']}",
                        200,
                        headers={'Authorization': f'Bearer {self.admin_token}'}
                    )
                    
                    if success:
                        # Now test OTP sending
                        success, _ = self.run_test(
                            "Send OTP to Test User",
                            "POST",
                            "auth/send-otp",
                            200,
                            data={"email": "testuser@example.com"}
                        )
                        return success
        
        return False

    def test_admin_user_management(self):
        """Test admin user management endpoints"""
        print("\n=== TESTING ADMIN USER MANAGEMENT ===")
        
        if not self.admin_token:
            print("❌ No admin token available")
            return False
        
        # Get all users
        success, users = self.run_test(
            "Get All Users",
            "GET",
            "admin/users",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        
        if not success:
            return False
        
        # Find a test user to work with
        test_user = None
        for user in users:
            if user.get('email') == 'testuser@example.com':
                test_user = user
                self.test_user_id = user['id']
                break
        
        if not test_user:
            print("   ⚠️ No test user found for management tests")
            return False
        
        # Test user details endpoint
        success, user_details = self.run_test(
            "Get User Details",
            "GET",
            f"admin/user-details/{self.test_user_id}",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        
        if success:
            print(f"   User details retrieved: {json.dumps(user_details, indent=2)}")
            # Check if profile data is included
            if 'profile_data' in user_details:
                print("   ✅ Profile data included in user details")
            else:
                print("   ⚠️ Profile data missing from user details")
        
        # Test reject user endpoint (this will delete the user)
        success, _ = self.run_test(
            "Reject User (Delete)",
            "POST",
            f"admin/reject-user/{self.test_user_id}",
            200,
            headers={'Authorization': f'Bearer {self.admin_token}'}
        )
        
        if success:
            # Verify user is deleted
            success, _ = self.run_test(
                "Verify User Deleted",
                "GET",
                f"admin/user-details/{self.test_user_id}",
                404,
                headers={'Authorization': f'Bearer {self.admin_token}'}
            )
            
            if success:
                print("   ✅ User successfully deleted after rejection")
            else:
                print("   ⚠️ User may not have been deleted properly")
        
        return True

def main():
    print("🎯 Starting Targeted NeuroLMS API Testing...")
    print("   Focus: OTP flow, Admin reject, Admin user details")
    
    tester = TargetedAPITester()

    # Test sequence focusing on reported fixes
    tests = [
        ("Admin Login", tester.test_admin_login_direct),
        ("OTP Flow", tester.test_otp_flow),
        ("Admin User Management", tester.test_admin_user_management),
    ]

    print(f"\n📋 Running {len(tests)} targeted test scenarios...")
    
    for test_name, test_func in tests:
        try:
            result = test_func()
            if not result:
                print(f"⚠️ {test_name} had issues - check details above")
        except Exception as e:
            print(f"❌ {test_name} crashed: {str(e)}")

    # Print final results
    print(f"\n📊 Final Results:")
    print(f"   Tests run: {tester.tests_run}")
    print(f"   Tests passed: {tester.tests_passed}")
    print(f"   Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    if tester.tests_passed >= tester.tests_run * 0.8:  # 80% success rate
        print("🎉 Backend tests mostly successful!")
        return 0
    else:
        print("⚠️ Significant backend issues found")
        return 1

if __name__ == "__main__":
    sys.exit(main())