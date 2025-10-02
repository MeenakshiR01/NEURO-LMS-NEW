from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timedelta, timezone
import jwt
from passlib.context import CryptContext
import google.generativeai as genai
import secrets

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Security setup
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = "neurodiversity_lms_secret_key_2025"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

# Create the main app without a prefix
app = FastAPI(title="Neurodiversity LMS API")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    role: str  # admin, teacher, parent, student
    first_name: str
    last_name: str
    is_approved: bool = False
    is_active: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    profile_data: Dict[str, Any] = Field(default_factory=dict)

class UserRegistration(BaseModel):
    email: EmailStr
    password: str
    role: str
    first_name: str
    last_name: str
    profile_data: Dict[str, Any] = Field(default_factory=dict)

class UserLogin(BaseModel):
    email: EmailStr
    password: str
    otp: Optional[str] = None

class OTPRequest(BaseModel):
    email: EmailStr

class ChatMessage(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    session_id: str
    message: str
    response: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class LessonCreate(BaseModel):
    title: str
    description: str
    content: str
    subject: str
    grade_level: str
    accommodations: List[str] = Field(default_factory=list)

class Lesson(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    content: str
    teacher_id: str
    subject: str
    grade_level: str
    accommodations: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StudentProgress(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    lesson_id: str
    completed: bool = False
    score: Optional[int] = None
    time_spent: Optional[int] = None  # in minutes
    notes: Optional[str] = None
    completed_at: Optional[datetime] = None

class ChildProfileInput(BaseModel):
    name: str
    age: int
    grade: str
    diagnosis: str
    iep_goals: str
    sensory_profile: str
    interests: str

class ChildProfile(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    parent_id: str
    name: str
    age: int
    grade: str
    diagnosis: str
    iep_goals: str
    sensory_profile: str
    interests: str
    is_approved: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    student_user_id: Optional[str] = None  # Will be created after approval

# Helper Functions
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except jwt.PyJWTError:
        raise credentials_exception
    
    user = await db.users.find_one({"email": email})
    if user is None:
        raise credentials_exception
    return User(**user)

def generate_otp():
    # Fixed OTP for all non-admin users for easier testing
    return "123456"

async def send_otp_email(email: str, otp: str):
    # Mock email sending - in production, integrate with email service
    print(f"📧 Mock Email: OTP for {email} is {otp}")
    return True

# Configure Gemini AI
genai.configure(api_key=os.environ.get('GEMINI_API_KEY'))

# Initialize default admin user
async def create_default_admin():
    admin_exists = await db.users.find_one({"email": "admin@example.com"})
    if not admin_exists:
        admin_user = {
            "id": str(uuid.uuid4()),
            "email": "admin@example.com",
            "password_hash": get_password_hash("Admin@123"),
            "role": "admin",
            "first_name": "Admin",
            "last_name": "User",
            "is_approved": True,
            "is_active": True,
            "created_at": datetime.now(timezone.utc),
            "profile_data": {}
        }
        await db.users.insert_one(admin_user)
        print("✅ Default admin user created")

# Routes
@api_router.get("/")
async def root():
    return {"message": "Neurodiversity LMS API is running"}

@api_router.post("/auth/register")
async def register_user(user_data: UserRegistration):
    # Check if user already exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Create user (not approved by default, except admin)
    user_dict = {
        "id": str(uuid.uuid4()),
        "email": user_data.email,
        "password_hash": get_password_hash(user_data.password),
        "role": user_data.role,
        "first_name": user_data.first_name,
        "last_name": user_data.last_name,
        "is_approved": user_data.role == "admin",  # Only admin auto-approved
        "is_active": False,
        "created_at": datetime.now(timezone.utc),
        "profile_data": user_data.profile_data
    }
    
    await db.users.insert_one(user_dict)
    return {"message": "User registered successfully. Awaiting admin approval."}

@api_router.post("/auth/send-otp")
async def send_otp(otp_request: OTPRequest):
    user = await db.users.find_one({"email": otp_request.email})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if not user.get("is_approved", False):
        raise HTTPException(status_code=403, detail="Account not approved by admin")
    
    # Generate and store OTP
    otp = generate_otp()
    await db.otps.insert_one({
        "email": otp_request.email,
        "otp": otp,
        "expires_at": datetime.now(timezone.utc) + timedelta(minutes=10),
        "used": False
    })
    
    await send_otp_email(otp_request.email, otp)
    return {"message": "OTP sent successfully"}

@api_router.post("/auth/login")
async def login_user(login_data: UserLogin):
    user = await db.users.find_one({"email": login_data.email})
    if not user or not verify_password(login_data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.get("is_approved", False):
        raise HTTPException(status_code=403, detail="Account not approved by admin")
    
    # Admin login - skip OTP verification
    if user["role"] == "admin":
        await db.users.update_one(
            {"email": login_data.email},
            {"$set": {"is_active": True}}
        )
        
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user["email"], "role": user["role"]},
            expires_delta=access_token_expires
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "email": user["email"],
                "role": user["role"],
                "first_name": user["first_name"],
                "last_name": user["last_name"]
            }
        }
    
    # For non-admin users, require OTP
    if login_data.otp:
        # Verify OTP
        otp_record = await db.otps.find_one({
            "email": login_data.email,
            "otp": login_data.otp,
            "used": False,
            "expires_at": {"$gt": datetime.now(timezone.utc)}
        })
        
        if not otp_record:
            raise HTTPException(status_code=401, detail="Invalid or expired OTP")
        
        # Mark OTP as used
        await db.otps.update_one(
            {"_id": otp_record["_id"]},
            {"$set": {"used": True}}
        )
        
        # Update user active status
        await db.users.update_one(
            {"email": login_data.email},
            {"$set": {"is_active": True}}
        )
        
        access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
        access_token = create_access_token(
            data={"sub": user["email"], "role": user["role"]},
            expires_delta=access_token_expires
        )
        
        return {
            "access_token": access_token,
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "email": user["email"],
                "role": user["role"],
                "first_name": user["first_name"],
                "last_name": user["last_name"]
            }
        }
    else:
        return {"message": "OTP required", "otp_required": True}

@api_router.get("/users/me")
async def get_current_user_info(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.get("/admin/users")
async def get_all_users(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = await db.users.find({}).to_list(1000)
    return [{"id": u["id"], "email": u["email"], "role": u["role"], 
             "first_name": u["first_name"], "last_name": u["last_name"],
             "is_approved": u.get("is_approved", False),
             "is_active": u.get("is_active", False)} for u in users]

@api_router.post("/admin/approve-user/{user_id}")
async def approve_user(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"is_approved": True}}
    )
    return {"message": "User approved successfully"}

@api_router.post("/admin/reject-user/{user_id}")
async def reject_user(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Delete the user instead of just marking as rejected
    result = await db.users.delete_one({"id": user_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {"message": "User rejected and removed successfully"}

@api_router.get("/admin/user-details/{user_id}")
async def get_user_details(user_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    return {
        "id": user["id"],
        "email": user["email"],
        "role": user["role"],
        "first_name": user["first_name"],
        "last_name": user["last_name"],
        "is_approved": user.get("is_approved", False),
        "is_active": user.get("is_active", False),
        "created_at": user.get("created_at"),
        "profile_data": user.get("profile_data", {})
    }

@api_router.post("/ai-tutor/chat")
async def ai_tutor_chat(message: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    
    try:
        # Initialize Gemini model with autism-friendly system prompt
        model = genai.GenerativeModel('gemini-2.5-flash')
        
        # Create autism-friendly system context
        system_context = """You are a patient, supportive AI tutor specialized in helping neurodiverse students, particularly those on the autism spectrum. 

Guidelines for your responses:
- Use clear, simple language
- Break down complex concepts into small steps
- Be encouraging and positive
- Provide concrete examples when possible
- Be understanding of different learning styles
- Keep responses concise but helpful
- Use encouraging language like "Great question!" or "You're doing well!"
- Avoid overwhelming the student with too much information at once

Remember: You're helping students who may need extra patience and support."""

        # Combine system context with user message
        full_prompt = f"{system_context}\n\nStudent question: {message}\n\nPlease provide a helpful, autism-friendly response:"
        
        # Generate response using Gemini
        response = model.generate_content(full_prompt)
        ai_response = response.text
        
        # Save chat history
        chat_record = {
            "id": str(uuid.uuid4()),
            "user_id": current_user.id,
            "session_id": f"student_{current_user.id}",
            "message": message,
            "response": ai_response,
            "timestamp": datetime.now(timezone.utc)
        }
        await db.chat_history.insert_one(chat_record)
        
        return {"response": ai_response}
    except Exception as e:
        print(f"Gemini AI Tutor error: {e}")
        return {"response": "I'm sorry, I'm having trouble right now. Please try again later. 😊"}

@api_router.get("/lessons")
async def get_lessons(current_user: User = Depends(get_current_user)):
    if current_user.role in ["student", "parent"]:
        # Students and parents see assigned lessons
        lessons = await db.lessons.find({}).to_list(100)
    else:
        # Teachers and admins see all lessons
        lessons = await db.lessons.find({}).to_list(100)
    
    return [Lesson(**lesson) for lesson in lessons]

@api_router.post("/lessons")
async def create_lesson(lesson_data: LessonCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Teacher or admin access required")
    
    # Create full lesson object with teacher_id
    lesson_dict = lesson_data.dict()
    lesson_dict["id"] = str(uuid.uuid4())
    lesson_dict["teacher_id"] = current_user.id
    lesson_dict["created_at"] = datetime.now(timezone.utc)
    
    await db.lessons.insert_one(lesson_dict)
    return {"message": "Lesson created successfully", "lesson_id": lesson_dict["id"]}

@api_router.put("/lessons/{lesson_id}")
async def update_lesson(lesson_id: str, lesson_data: LessonCreate, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Teacher or admin access required")
    
    # Check if lesson exists and belongs to teacher (unless admin)
    existing_lesson = await db.lessons.find_one({"id": lesson_id})
    if not existing_lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    if current_user.role == "teacher" and existing_lesson["teacher_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Can only edit your own lessons")
    
    # Update lesson
    lesson_dict = lesson_data.dict()
    lesson_dict["teacher_id"] = current_user.id
    lesson_dict["updated_at"] = datetime.now(timezone.utc)
    
    await db.lessons.update_one(
        {"id": lesson_id},
        {"$set": lesson_dict}
    )
    
    return {"message": "Lesson updated successfully"}

@api_router.get("/lessons/{lesson_id}")
async def get_lesson_details(lesson_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin", "student"]:
        raise HTTPException(status_code=403, detail="Access denied")
    
    lesson = await db.lessons.find_one({"id": lesson_id})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    # Teachers can only see their own lessons, students can see assigned lessons
    if current_user.role == "teacher" and lesson["teacher_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Can only view your own lessons")
    
    if current_user.role == "student":
        # Check if lesson is assigned to this student
        assignment = await db.lesson_assignments.find_one({
            "lesson_id": lesson_id,
            "student_id": current_user.id
        })
        if not assignment:
            raise HTTPException(status_code=403, detail="Lesson not assigned to you")
    
    return Lesson(**lesson)

# Child Management Endpoints
@api_router.post("/parent/add-child")
async def add_child(child_data: ChildProfileInput, current_user: User = Depends(get_current_user)):
    if current_user.role != "parent":
        raise HTTPException(status_code=403, detail="Parent access required")
    
    child_dict = child_data.dict()
    child_dict["id"] = str(uuid.uuid4())
    child_dict["parent_id"] = current_user.id
    child_dict["is_approved"] = False
    child_dict["created_at"] = datetime.now(timezone.utc)
    child_dict["student_user_id"] = None
    
    await db.children.insert_one(child_dict)
    return {"message": "Child profile submitted for admin approval"}

@api_router.get("/admin/pending-children")
async def get_pending_children(current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    children = await db.children.find({"is_approved": False}).to_list(100)
    
    # Get parent info for each child
    result = []
    for child in children:
        parent = await db.users.find_one({"id": child["parent_id"]})
        child_info = {
            "id": child["id"],
            "name": child["name"],
            "age": child["age"],
            "grade": child["grade"],
            "diagnosis": child["diagnosis"],
            "parent_name": f"{parent['first_name']} {parent['last_name']}" if parent else "Unknown",
            "parent_email": parent["email"] if parent else "Unknown",
            "created_at": child["created_at"]
        }
        result.append(child_info)
    
    return result

@api_router.post("/admin/approve-child/{child_id}")
async def approve_child(child_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Get child details
    child = await db.children.find_one({"id": child_id})
    if not child:
        raise HTTPException(status_code=404, detail="Child not found")
    
    # Generate student email and password
    name_parts = child["name"].lower().replace(" ", ".").replace("'", "").replace("-", ".")
    student_email = f"{name_parts}@student.neurolms.com"
    
    # Create student user account
    student_user = {
        "id": str(uuid.uuid4()),
        "email": student_email,
        "password_hash": get_password_hash("student123"),  # Default password
        "role": "student",
        "first_name": child["name"].split()[0],
        "last_name": " ".join(child["name"].split()[1:]) if len(child["name"].split()) > 1 else "",
        "is_approved": True,
        "is_active": False,
        "created_at": datetime.now(timezone.utc),
        "profile_data": {
            "age": child["age"],
            "grade": child["grade"],
            "diagnosis": child["diagnosis"],
            "parent_id": child["parent_id"]
        }
    }
    
    # Insert student user
    await db.users.insert_one(student_user)
    
    # Update child as approved and link to student account
    await db.children.update_one(
        {"id": child_id},
        {
            "$set": {
                "is_approved": True,
                "student_user_id": student_user["id"]
            }
        }
    )
    
    return {
        "message": "Child approved and student account created",
        "student_email": student_email,
        "student_password": "student123"
    }

@api_router.post("/admin/reject-child/{child_id}")
async def reject_child(child_id: str, current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = await db.children.delete_one({"id": child_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Child not found")
    
    return {"message": "Child profile rejected and removed"}

@api_router.get("/parent/my-children")
async def get_my_children(current_user: User = Depends(get_current_user)):
    if current_user.role != "parent":
        raise HTTPException(status_code=403, detail="Parent access required")
    
    # Get all children (approved and pending) for this parent
    children = await db.children.find({"parent_id": current_user.id}).to_list(100)
    
    result = []
    for child in children:
        child_info = {
            "id": child["id"],
            "name": child["name"],
            "age": child["age"],
            "grade": child["grade"],
            "diagnosis": child["diagnosis"],
            "is_approved": child.get("is_approved", False),
            "created_at": child["created_at"],
            "student_user_id": child.get("student_user_id")
        }
        
        # If approved, get student login details
        if child_info["is_approved"] and child_info["student_user_id"]:
            student_user = await db.users.find_one({"id": child_info["student_user_id"]})
            if student_user:
                child_info["student_email"] = student_user["email"]
                child_info["student_password"] = "student123"  # Default password
        
        result.append(child_info)
    
    return result

@api_router.get("/teacher/students")
async def get_teacher_students(current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Teacher or admin access required")
    
    # Get all approved students
    students = await db.users.find({"role": "student", "is_approved": True}).to_list(100)
    
    result = []
    for student in students:
        student_info = {
            "id": student["id"],
            "email": student["email"],
            "first_name": student["first_name"],
            "last_name": student["last_name"],
            "age": student.get("profile_data", {}).get("age", "Unknown"),
            "grade": student.get("profile_data", {}).get("grade", "Unknown"),
            "diagnosis": student.get("profile_data", {}).get("diagnosis", "Not specified")
        }
        result.append(student_info)
    
    return result

class LessonAssignment(BaseModel):
    lesson_id: str
    student_ids: List[str]

@api_router.post("/teacher/assign-lesson")
async def assign_lesson(assignment: LessonAssignment, current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Teacher or admin access required")
    
    # Verify lesson exists and belongs to teacher (unless admin)
    lesson = await db.lessons.find_one({"id": assignment.lesson_id})
    if not lesson:
        raise HTTPException(status_code=404, detail="Lesson not found")
    
    if current_user.role == "teacher" and lesson["teacher_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Can only assign your own lessons")
    
    # Create assignments
    assignments = []
    for student_id in assignment.student_ids:
        assignment_doc = {
            "id": str(uuid.uuid4()),
            "lesson_id": assignment.lesson_id,
            "student_id": student_id,
            "assigned_by": current_user.id,
            "assigned_at": datetime.now(timezone.utc),
            "completed": False
        }
        assignments.append(assignment_doc)
    
    if assignments:
        await db.lesson_assignments.insert_many(assignments)
    
    return {"message": f"Lesson assigned to {len(assignments)} students"}

class DailyFeelingRequest(BaseModel):
    feeling_emoji: str
    feeling_text: str
    notes: Optional[str] = None

class DailyFeelingRequest(BaseModel):
    feeling_emoji: str
    feeling_text: str
    notes: Optional[str] = None

class DailyFeeling(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    student_id: str
    feeling_emoji: str
    feeling_text: str
    notes: Optional[str] = None
    date: str  # YYYY-MM-DD format
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

@api_router.get("/student/assigned-lessons")
async def get_student_assigned_lessons(current_user: User = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    
    # Get lessons assigned to this student
    assignments = await db.lesson_assignments.find({"student_id": current_user.id}).to_list(100)
    
    result = []
    for assignment in assignments:
        # Get lesson details
        lesson = await db.lessons.find_one({"id": assignment["lesson_id"]})
        if lesson:
            lesson_info = {
                "assignment_id": assignment["id"],
                "lesson_id": lesson["id"],
                "title": lesson["title"],
                "description": lesson["description"],
                "content": lesson["content"],
                "subject": lesson["subject"],
                "grade_level": lesson.get("grade_level", ""),
                "accommodations": lesson.get("accommodations", []),
                "assigned_at": assignment["assigned_at"],
                "completed": assignment.get("completed", False)
            }
            result.append(lesson_info)
    
    return result

@api_router.post("/student/daily-feeling")
async def add_daily_feeling(feeling: DailyFeelingRequest, current_user: User = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    
    # Check if feeling already exists for today
    today = datetime.now(timezone.utc).date().isoformat()
    existing_feeling = await db.daily_feelings.find_one({
        "student_id": current_user.id,
        "date": today
    })
    
    feeling_dict = feeling.dict()
    feeling_dict["student_id"] = current_user.id
    feeling_dict["date"] = today
    
    if existing_feeling:
        # Update existing feeling
        await db.daily_feelings.update_one(
            {"_id": existing_feeling["_id"]},
            {"$set": feeling_dict}
        )
        return {"message": "Daily feeling updated successfully"}
    else:
        # Create new feeling
        await db.daily_feelings.insert_one(feeling_dict)
        return {"message": "Daily feeling recorded successfully"}

@api_router.get("/student/my-feelings")
async def get_my_feelings(current_user: User = Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    
    # Get last 7 days of feelings
    feelings = await db.daily_feelings.find(
        {"student_id": current_user.id}
    ).sort("date", -1).limit(7).to_list(7)
    
    return feelings

@api_router.get("/teacher/student-feelings")
async def get_student_feelings(current_user: User = Depends(get_current_user)):
    if current_user.role not in ["teacher", "admin"]:
        raise HTTPException(status_code=403, detail="Teacher or admin access required")
    
    # Get all students and their recent feelings
    students = await db.users.find({"role": "student", "is_approved": True}).to_list(100)
    
    result = []
    for student in students:
        # Get student's recent feelings (last 7 days)
        feelings_raw = await db.daily_feelings.find(
            {"student_id": student["id"]}
        ).sort("date", -1).limit(7).to_list(7)
        
        # Clean feelings data to remove MongoDB ObjectId
        feelings = []
        for feeling in feelings_raw:
            clean_feeling = {
                "feeling_emoji": feeling.get("feeling_emoji", ""),
                "feeling_text": feeling.get("feeling_text", ""),
                "notes": feeling.get("notes", ""),
                "date": feeling.get("date", ""),
                "timestamp": feeling.get("timestamp")
            }
            feelings.append(clean_feeling)
        
        student_feelings = {
            "student_id": student["id"],
            "student_name": f"{student['first_name']} {student['last_name']}",
            "recent_feelings": feelings
        }
        result.append(student_feelings)
    
    return result

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup_event():
    await create_default_admin()
    print("🚀 Neurodiversity LMS API started successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()