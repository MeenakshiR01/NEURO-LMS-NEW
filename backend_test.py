import requests
import sys
import json
from datetime import datetime

class NeuroLMSAPITester:
    def __init__(self, base_url="https://neuro-lms.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.admin_token = None
        self.teacher_token = None
        self.student_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.lesson_id = None
        self.student_id = None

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
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, token=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = f'Bearer {token}'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)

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
                    print(f"Response: {response.json()}")
                except:
                    print(f"Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_admin_login(self):
        """Test admin login"""
        success, response = self.run_test(
            "Admin Login",
            "POST",
            "auth/login",
            200,
            data={"email": "admin@example.com", "password": "Admin@123"}
        )
        if success and 'access_token' in response:
            self.admin_token = response['access_token']
            return True
        return False

    def test_teacher_login(self):
        """Test teacher login with OTP"""
        # First send OTP
        success, _ = self.run_test(
            "Teacher Send OTP",
            "POST",
            "auth/send-otp",
            200,
            data={"email": "teacher@example.com"}
        )
        if not success:
            return False

        # Then login with OTP
        success, response = self.run_test(
            "Teacher Login with OTP",
            "POST",
            "auth/login",
            200,
            data={"email": "teacher@example.com", "password": "Teacher123", "otp": "123456"}
        )
        if success and 'access_token' in response:
            self.teacher_token = response['access_token']
            return True
        return False

    def test_student_login(self):
        """Test student login with OTP"""
        # First send OTP
        success, _ = self.run_test(
            "Student Send OTP",
            "POST",
            "auth/send-otp",
            200,
            data={"email": "emma.test.child@student.neurolms.com"}
        )
        if not success:
            return False

        # Then login with OTP
        success, response = self.run_test(
            "Student Login with OTP",
            "POST",
            "auth/login",
            200,
            data={"email": "emma.test.child@student.neurolms.com", "password": "student123", "otp": "123456"}
        )
        if success and 'access_token' in response:
            self.student_token = response['access_token']
            # Get student ID for later use
            user_success, user_response = self.run_test(
                "Get Student User Info",
                "GET",
                "users/me",
                200,
                token=self.student_token
            )
            if user_success:
                self.student_id = user_response.get('id')
            return True
        return False

    def test_create_lesson(self):
        """Test lesson creation"""
        lesson_data = {
            "title": "Test Math Lesson",
            "description": "A test lesson for basic math concepts",
            "content": "This lesson covers addition and subtraction with visual aids and hands-on activities.",
            "subject": "Math",
            "grade_level": "1st",
            "accommodations": ["Visual supports", "Extended time"]
        }
        
        success, response = self.run_test(
            "Create Lesson",
            "POST",
            "lessons",
            200,
            data=lesson_data,
            token=self.teacher_token
        )
        if success and 'lesson_id' in response:
            self.lesson_id = response['lesson_id']
            return True
        return False

    def test_get_lesson_details(self):
        """Test getting lesson details"""
        if not self.lesson_id:
            print("❌ No lesson ID available for testing")
            return False
            
        success, response = self.run_test(
            "Get Lesson Details",
            "GET",
            f"lessons/{self.lesson_id}",
            200,
            token=self.teacher_token
        )
        return success

    def test_edit_lesson(self):
        """Test lesson editing"""
        if not self.lesson_id:
            print("❌ No lesson ID available for testing")
            return False
            
        updated_lesson_data = {
            "title": "Updated Math Lesson",
            "description": "An updated test lesson for basic math concepts",
            "content": "This updated lesson covers addition, subtraction, and multiplication with visual aids.",
            "subject": "Math",
            "grade_level": "2nd",
            "accommodations": ["Visual supports", "Extended time", "Frequent breaks"]
        }
        
        success, response = self.run_test(
            "Update Lesson",
            "PUT",
            f"lessons/{self.lesson_id}",
            200,
            data=updated_lesson_data,
            token=self.teacher_token
        )
        return success

    def test_assign_lesson(self):
        """Test lesson assignment"""
        if not self.lesson_id or not self.student_id:
            print("❌ Missing lesson ID or student ID for assignment test")
            return False
            
        assignment_data = {
            "lesson_id": self.lesson_id,
            "student_ids": [self.student_id]
        }
        
        success, response = self.run_test(
            "Assign Lesson to Student",
            "POST",
            "teacher/assign-lesson",
            200,
            data=assignment_data,
            token=self.teacher_token
        )
        return success

    def test_get_assigned_lessons(self):
        """Test getting assigned lessons for student"""
        success, response = self.run_test(
            "Get Student Assigned Lessons",
            "GET",
            "student/assigned-lessons",
            200,
            token=self.student_token
        )
        if success:
            print(f"📚 Student has {len(response)} assigned lessons")
        return success

    def test_daily_feeling(self):
        """Test daily feeling recording"""
        feeling_data = {
            "feeling_emoji": "😊",
            "feeling_text": "Happy",
            "notes": "Had a great day learning math!"
        }
        
        success, response = self.run_test(
            "Record Daily Feeling",
            "POST",
            "student/daily-feeling",
            200,
            data=feeling_data,
            token=self.student_token
        )
        return success

    def test_get_student_feelings(self):
        """Test teacher viewing student feelings"""
        success, response = self.run_test(
            "Get Student Feelings (Teacher View)",
            "GET",
            "teacher/student-feelings",
            200,
            token=self.teacher_token
        )
        if success:
            print(f"😊 Found feelings data for {len(response)} students")
        return success

    def test_get_teacher_students(self):
        """Test getting teacher's students"""
        success, response = self.run_test(
            "Get Teacher Students",
            "GET",
            "teacher/students",
            200,
            token=self.teacher_token
        )
        if success:
            print(f"🎓 Teacher has {len(response)} students")
        return success

def main():
    print("🧪 Starting Neurodiversity LMS API Testing...")
    print("=" * 50)
    
    tester = NeuroLMSAPITester()
    
    # Test authentication flow
    print("\n📋 AUTHENTICATION TESTS")
    print("-" * 30)
    
    if not tester.test_admin_login():
        print("❌ Admin login failed, stopping tests")
        return 1
    
    if not tester.test_teacher_login():
        print("❌ Teacher login failed, stopping tests")
        return 1
        
    if not tester.test_student_login():
        print("❌ Student login failed, stopping tests")
        return 1

    # Test lesson management
    print("\n📚 LESSON MANAGEMENT TESTS")
    print("-" * 30)
    
    tester.test_get_teacher_students()
    tester.test_create_lesson()
    tester.test_get_lesson_details()
    tester.test_edit_lesson()
    tester.test_assign_lesson()
    
    # Test student features
    print("\n🎓 STUDENT FEATURES TESTS")
    print("-" * 30)
    
    tester.test_get_assigned_lessons()
    tester.test_daily_feeling()
    
    # Test teacher features
    print("\n👩‍🏫 TEACHER FEATURES TESTS")
    print("-" * 30)
    
    tester.test_get_student_feelings()

    # Print final results
    print("\n" + "=" * 50)
    print(f"📊 FINAL RESULTS: {tester.tests_passed}/{tester.tests_run} tests passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print(f"⚠️  {tester.tests_run - tester.tests_passed} tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
