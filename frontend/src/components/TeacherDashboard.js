import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { toast } from 'sonner';

const TeacherDashboard = ({ user, onLogout }) => {
  const [lessons, setLessons] = useState([]);
  const [students, setStudents] = useState([]);
  const [showCreateLesson, setShowCreateLesson] = useState(false);
  const [showEditLesson, setShowEditLesson] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  const [loading, setLoading] = useState(false);
  const [studentFeelings, setStudentFeelings] = useState([]);
  
  const [lessonForm, setLessonForm] = useState({
    title: '',
    description: '',
    content: '',
    subject: '',
    grade_level: '',
    accommodations: [],
    assigned_students: []
  });

  const availableAccommodations = [
    'Extended time',
    'Simplified language',
    'Visual supports',
    'Text-to-speech',
    'Frequent breaks',
    'Sensory tools',
    'One-on-one support',
    'Quiet environment',
    'Alternative assessments'
  ];

  const subjects = ['Math', 'English', 'Science', 'Social Studies', 'Art', 'Music', 'PE', 'Life Skills'];
  const grades = ['Pre-K', 'K', '1st', '2nd', '3rd', '4th', '5th', '6th'];

  useEffect(() => {
    fetchLessons();
    fetchStudents();
    fetchStudentFeelings();
  }, []);

  const fetchStudentFeelings = async () => {
    try {
      const response = await axios.get('/teacher/student-feelings');
      setStudentFeelings(response.data);
    } catch (error) {
      console.error('Failed to fetch student feelings');
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await axios.get('/teacher/students');
      setStudents(response.data);
    } catch (error) {
      console.error('Failed to fetch students');
    }
  };

  const fetchLessons = async () => {
    try {
      const response = await axios.get('/lessons');
      setLessons(response.data);
    } catch (error) {
      console.log('Lessons not available yet');
    }
  };

  const handleCreateLesson = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // Create lesson
      const lessonResponse = await axios.post('/lessons', {
        title: lessonForm.title,
        description: lessonForm.description,
        content: lessonForm.content,
        subject: lessonForm.subject,
        grade_level: lessonForm.grade_level,
        accommodations: lessonForm.accommodations
      });
      
      // If students are assigned, assign the lesson
      if (lessonForm.assigned_students.length > 0) {
        await axios.post('/teacher/assign-lesson', {
          lesson_id: lessonResponse.data.lesson_id,
          student_ids: lessonForm.assigned_students
        });
        toast.success(`Lesson created and assigned to ${lessonForm.assigned_students.length} students!`);
      } else {
        toast.success('Lesson created successfully!');
      }
      
      setShowCreateLesson(false);
      setLessonForm({
        title: '',
        description: '',
        content: '',
        subject: '',
        grade_level: '',
        accommodations: [],
        assigned_students: []
      });
      fetchLessons();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create lesson');
    } finally {
      setLoading(false);
    }
  };

  const handleAccommodationChange = (accommodation, checked) => {
    setLessonForm(prev => ({
      ...prev,
      accommodations: checked 
        ? [...prev.accommodations, accommodation]
        : prev.accommodations.filter(a => a !== accommodation)
    }));
  };

  const handleEditLesson = async (lessonId) => {
    try {
      const response = await axios.get(`/lessons/${lessonId}`);
      const lesson = response.data;
      
      // Populate the lesson form with existing data
      setLessonForm({
        title: lesson.title,
        description: lesson.description,
        content: lesson.content,
        subject: lesson.subject,
        grade_level: lesson.grade_level || '',
        accommodations: lesson.accommodations || [],
        assigned_students: [] // Don't pre-select students for editing
      });
      
      setEditingLesson(lesson);
      setShowEditLesson(true);
    } catch (error) {
      toast.error('Failed to load lesson details');
    }
  };

  const handleUpdateLesson = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.put(`/lessons/${editingLesson.id}`, {
        title: lessonForm.title,
        description: lessonForm.description,
        content: lessonForm.content,
        subject: lessonForm.subject,
        grade_level: lessonForm.grade_level,
        accommodations: lessonForm.accommodations
      });
      
      toast.success('Lesson updated successfully!');
      setShowEditLesson(false);
      setEditingLesson(null);
      setLessonForm({
        title: '',
        description: '',
        content: '',
        subject: '',
        grade_level: '',
        accommodations: [],
        assigned_students: []
      });
      fetchLessons();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update lesson');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 playful-font">
                Teacher Dashboard 👩‍🏫
              </h1>
              <p className="text-gray-600">Welcome back, {user.first_name}!</p>
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-green-100 text-green-700 px-3 py-1">
                👩‍🏫 Teacher
              </Badge>
              <Button 
                onClick={onLogout}
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                data-testid="teacher-logout-button"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">My Students</p>
                  <p className="text-2xl font-bold text-gray-900">{students.length}</p>
                </div>
                <div className="text-3xl">🎓</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Lessons Created</p>
                  <p className="text-2xl font-bold text-gray-900">{lessons.length}</p>
                </div>
                <div className="text-3xl">📚</div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">This Week</p>
                  <p className="text-2xl font-bold text-gray-900">12</p>
                  <p className="text-xs text-gray-500">lessons completed</p>
                </div>
                <div className="text-3xl">📈</div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="lessons" className="space-y-6">
          <TabsList>
            <TabsTrigger value="lessons" data-testid="lessons-tab">📚 My Lessons</TabsTrigger>
            <TabsTrigger value="students" data-testid="students-tab">🎓 My Students</TabsTrigger>
            <TabsTrigger value="feelings" data-testid="feelings-tab">😊 Student Feelings</TabsTrigger>
            <TabsTrigger value="create" data-testid="create-tab">➕ Create Content</TabsTrigger>
          </TabsList>

          <TabsContent value="lessons">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <span>📚</span>
                  <span>My Lessons</span>
                </CardTitle>
                <Button 
                  onClick={() => setShowCreateLesson(true)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                  data-testid="create-lesson-button"
                >
                  ➕ New Lesson
                </Button>
              </CardHeader>
              <CardContent>
                {lessons.length === 0 ? (
                  <div className="text-center py-12" data-testid="no-lessons">
                    <div className="text-4xl mb-4">📚</div>
                    <p className="text-gray-600 mb-4">No lessons created yet</p>
                    <Button 
                      onClick={() => setShowCreateLesson(true)}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      data-testid="first-lesson-button"
                    >
                      Create Your First Lesson
                    </Button>
                  </div>
                ) : (
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {lessons.map((lesson, index) => (
                      <Card key={lesson.id} className="hover:shadow-lg transition-shadow" data-testid={`lesson-card-${index}`}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between mb-3">
                            <Badge className="bg-blue-100 text-blue-700">
                              {lesson.subject}
                            </Badge>
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleEditLesson(lesson.id)}
                              data-testid={`edit-lesson-${index}`}
                            >
                              ✏️ Edit
                            </Button>
                          </div>
                          <h3 className="font-semibold mb-2">{lesson.title}</h3>
                          <p className="text-sm text-gray-600 mb-3">{lesson.description}</p>
                          {lesson.accommodations && lesson.accommodations.length > 0 && (
                            <div className="mb-3">
                              <p className="text-xs font-medium text-gray-700 mb-1">Accommodations:</p>
                              <div className="flex flex-wrap gap-1">
                                {lesson.accommodations.slice(0, 2).map((acc, i) => (
                                  <Badge key={i} variant="secondary" className="text-xs">
                                    {acc}
                                  </Badge>
                                ))}
                                {lesson.accommodations.length > 2 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{lesson.accommodations.length - 2} more
                                  </Badge>
                                )}
                              </div>
                            </div>
                          )}
                          <Button size="sm" className="w-full" data-testid={`view-lesson-${index}`}>
                            View Lesson
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="students">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>🎓</span>
                  <span>My Students</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student Name</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Grade & Diagnosis</TableHead>
                      <TableHead>Progress</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {students.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-8">
                          <div className="text-gray-500">
                            <div className="text-4xl mb-2">👨‍🎓</div>
                            <p>No students available yet</p>
                            <p className="text-sm mt-1">Students will appear here after admin approves them</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      students.map((student, index) => (
                        <TableRow key={student.id} data-testid={`student-row-${index}`}>
                          <TableCell className="font-medium">
                            {student.first_name} {student.last_name}
                          </TableCell>
                          <TableCell>{student.age || 'Unknown'}</TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <Badge variant="secondary" className="text-xs">
                                Grade: {student.grade || 'Unknown'}
                              </Badge>
                              {student.diagnosis && student.diagnosis !== 'Not specified' && (
                                <Badge variant="outline" className="text-xs">
                                  {student.diagnosis}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <div className="w-16 bg-gray-200 rounded-full h-2">
                                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '0%' }}></div>
                              </div>
                              <span className="text-sm text-gray-600">0%</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-2">
                              <Button size="sm" variant="outline" data-testid={`view-student-${index}`}>
                                View Profile
                              </Button>
                              <Button size="sm" data-testid={`assign-lesson-${index}`}>
                                Assign Lesson
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feelings">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>😊</span>
                  <span>Student Daily Feelings</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {studentFeelings.length === 0 ? (
                  <div className="text-center py-12" data-testid="no-feelings">
                    <div className="text-4xl mb-4">😊</div>
                    <p className="text-gray-600 mb-4">No student feelings recorded yet</p>
                    <p className="text-sm text-gray-500">Students can share their daily feelings which will appear here</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {studentFeelings.map((studentFeeling) => (
                      <Card key={studentFeeling.student_id} className="border-l-4 border-l-blue-400" data-testid={`student-feelings-${studentFeeling.student_id}`}>
                        <CardContent className="p-4">
                          <h3 className="font-semibold mb-3 text-lg">{studentFeeling.student_name}</h3>
                          {studentFeeling.recent_feelings.length === 0 ? (
                            <p className="text-gray-500 text-sm">No feelings recorded yet</p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {studentFeeling.recent_feelings.map((feeling, index) => (
                                <div key={index} className="bg-gray-50 rounded-lg p-3 text-center" data-testid={`feeling-entry-${index}`}>
                                  <div className="text-2xl mb-1">{feeling.feeling_emoji}</div>
                                  <div className="font-medium text-sm">{feeling.feeling_text}</div>
                                  <div className="text-xs text-gray-500 mt-1">{feeling.date}</div>
                                  {feeling.notes && (
                                    <div className="text-xs text-gray-600 mt-2 italic">"{feeling.notes}"</div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="create">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>➕</span>
                  <span>Create Learning Content</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-gray-300 hover:border-blue-400" onClick={() => setShowCreateLesson(true)} data-testid="create-lesson-card">
                    <CardContent className="p-6 text-center">
                      <div className="text-4xl mb-4">📚</div>
                      <h3 className="font-semibold mb-2">Create Lesson</h3>
                      <p className="text-sm text-gray-600">Design a new learning lesson with accommodations</p>
                    </CardContent>
                  </Card>
                  
                  <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-gray-300 hover:border-green-400" data-testid="create-quiz-card">
                    <CardContent className="p-6 text-center">
                      <div className="text-4xl mb-4">❓</div>
                      <h3 className="font-semibold mb-2">Create Quiz</h3>
                      <p className="text-sm text-gray-600">Design interactive assessments</p>
                      <Badge className="mt-2 bg-yellow-100 text-yellow-700">Coming Soon</Badge>
                    </CardContent>
                  </Card>
                  
                  <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-gray-300 hover:border-purple-400" data-testid="create-activity-card">
                    <CardContent className="p-6 text-center">
                      <div className="text-4xl mb-4">🎯</div>
                      <h3 className="font-semibold mb-2">Create Activity</h3>
                      <p className="text-sm text-gray-600">Build hands-on learning activities</p>
                      <Badge className="mt-2 bg-yellow-100 text-yellow-700">Coming Soon</Badge>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Create Lesson Modal */}
      <Dialog open={showCreateLesson} onOpenChange={setShowCreateLesson}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="create-lesson-modal">
          <DialogHeader>
            <DialogTitle>Create New Lesson</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleCreateLesson} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="title">Lesson Title *</Label>
                <Input
                  id="title"
                  placeholder="e.g., Colors and Shapes"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                  data-testid="lesson-title-input"
                />
              </div>
              <div>
                <Label htmlFor="subject">Subject *</Label>
                <Select value={lessonForm.subject} onValueChange={(value) => setLessonForm(prev => ({ ...prev, subject: value }))}>
                  <SelectTrigger data-testid="lesson-subject-select">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(subject => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="grade">Grade Level</Label>
              <Select value={lessonForm.grade_level} onValueChange={(value) => setLessonForm(prev => ({ ...prev, grade_level: value }))}>
                <SelectTrigger data-testid="lesson-grade-select">
                  <SelectValue placeholder="Select grade level" />
                </SelectTrigger>
                <SelectContent>
                  {grades.map(grade => (
                    <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="description">Description *</Label>
              <Textarea
                id="description"
                placeholder="Brief description of what students will learn..."
                value={lessonForm.description}
                onChange={(e) => setLessonForm(prev => ({ ...prev, description: e.target.value }))}
                required
                data-testid="lesson-description-input"
              />
            </div>
            
            <div>
              <Label htmlFor="content">Lesson Content *</Label>
              <Textarea
                id="content"
                placeholder="Detailed lesson content, instructions, and materials..."
                value={lessonForm.content}
                onChange={(e) => setLessonForm(prev => ({ ...prev, content: e.target.value }))}
                required
                rows={6}
                data-testid="lesson-content-input"
              />
            </div>
            
            <div>
              <Label>Accommodations</Label>
              <p className="text-sm text-gray-600 mb-3">Select accommodations for neurodiverse learners:</p>
              <div className="grid grid-cols-2 gap-2" data-testid="accommodations-section">
                {availableAccommodations.map((accommodation) => (
                  <div key={accommodation} className="flex items-center space-x-2">
                    <Checkbox
                      id={accommodation}
                      checked={lessonForm.accommodations.includes(accommodation)}
                      onCheckedChange={(checked) => handleAccommodationChange(accommodation, checked)}
                      data-testid={`accommodation-${accommodation.replace(/\s+/g, '-').toLowerCase()}`}
                    />
                    <Label htmlFor={accommodation} className="text-sm">
                      {accommodation}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div>
              <Label>Assign to Students (Optional)</Label>
              <p className="text-sm text-gray-600 mb-3">Select which students should receive this lesson:</p>
              {students.length === 0 ? (
                <div className="text-center py-4 text-gray-500">
                  <p className="text-sm">No students available to assign</p>
                  <p className="text-xs">Students will appear after admin approval</p>
                </div>
              ) : (
                <div className="max-h-32 overflow-y-auto border rounded-lg p-3 space-y-2" data-testid="students-selection">
                  {students.map((student) => (
                    <div key={student.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`student-${student.id}`}
                        checked={lessonForm.assigned_students.includes(student.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setLessonForm(prev => ({
                              ...prev,
                              assigned_students: [...prev.assigned_students, student.id]
                            }));
                          } else {
                            setLessonForm(prev => ({
                              ...prev,
                              assigned_students: prev.assigned_students.filter(id => id !== student.id)
                            }));
                          }
                        }}
                        data-testid={`assign-student-${student.id}`}
                      />
                      <Label htmlFor={`student-${student.id}`} className="text-sm">
                        {student.first_name} {student.last_name} ({student.grade || 'Unknown'})
                      </Label>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            <div className="flex space-x-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowCreateLesson(false)}
                data-testid="cancel-lesson-button"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !lessonForm.title || !lessonForm.description || !lessonForm.content}
                className="bg-green-600 hover:bg-green-700 text-white"
                data-testid="save-lesson-button"
              >
                {loading ? 'Creating...' : `Create${lessonForm.assigned_students.length > 0 ? ` & Assign to ${lessonForm.assigned_students.length} Students` : ' Lesson'}`}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Lesson Modal */}
      <Dialog open={showEditLesson} onOpenChange={setShowEditLesson}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="edit-lesson-modal">
          <DialogHeader>
            <DialogTitle>Edit Lesson</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleUpdateLesson} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-title">Lesson Title *</Label>
                <Input
                  id="edit-title"
                  placeholder="e.g., Colors and Shapes"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                  data-testid="edit-lesson-title-input"
                />
              </div>
              <div>
                <Label htmlFor="edit-subject">Subject *</Label>
                <Select value={lessonForm.subject} onValueChange={(value) => setLessonForm(prev => ({ ...prev, subject: value }))}>
                  <SelectTrigger data-testid="edit-lesson-subject-select">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(subject => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="edit-grade">Grade Level</Label>
              <Select value={lessonForm.grade_level} onValueChange={(value) => setLessonForm(prev => ({ ...prev, grade_level: value }))}>
                <SelectTrigger data-testid="edit-lesson-grade-select">
                  <SelectValue placeholder="Select grade level" />
                </SelectTrigger>
                <SelectContent>
                  {grades.map(grade => (
                    <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                placeholder="Brief description of what students will learn..."
                value={lessonForm.description}
                onChange={(e) => setLessonForm(prev => ({ ...prev, description: e.target.value }))}
                required
                data-testid="edit-lesson-description-input"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-content">Lesson Content *</Label>
              <Textarea
                id="edit-content"
                placeholder="Detailed lesson content, instructions, and materials..."
                value={lessonForm.content}
                onChange={(e) => setLessonForm(prev => ({ ...prev, content: e.target.value }))}
                required
                rows={6}
                data-testid="edit-lesson-content-input"
              />
            </div>
            
            <div>
              <Label>Accommodations</Label>
              <p className="text-sm text-gray-600 mb-3">Select accommodations for neurodiverse learners:</p>
              <div className="grid grid-cols-2 gap-2" data-testid="edit-accommodations-section">
                {availableAccommodations.map((accommodation) => (
                  <div key={accommodation} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-${accommodation}`}
                      checked={lessonForm.accommodations.includes(accommodation)}
                      onCheckedChange={(checked) => handleAccommodationChange(accommodation, checked)}
                      data-testid={`edit-accommodation-${accommodation.replace(/\s+/g, '-').toLowerCase()}`}
                    />
                    <Label htmlFor={`edit-${accommodation}`} className="text-sm">
                      {accommodation}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex space-x-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowEditLesson(false)}
                data-testid="cancel-edit-lesson-button"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !lessonForm.title || !lessonForm.description || !lessonForm.content}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                data-testid="update-lesson-button"
              >
                {loading ? 'Updating...' : 'Update Lesson'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Lesson Modal */}
      <Dialog open={showEditLesson} onOpenChange={setShowEditLesson}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="edit-lesson-modal">
          <DialogHeader>
            <DialogTitle>Edit Lesson</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleUpdateLesson} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-title">Lesson Title *</Label>
                <Input
                  id="edit-title"
                  placeholder="e.g., Colors and Shapes"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm(prev => ({ ...prev, title: e.target.value }))}
                  required
                  data-testid="edit-lesson-title-input"
                />
              </div>
              <div>
                <Label htmlFor="edit-subject">Subject *</Label>
                <Select value={lessonForm.subject} onValueChange={(value) => setLessonForm(prev => ({ ...prev, subject: value }))}>
                  <SelectTrigger data-testid="edit-lesson-subject-select">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map(subject => (
                      <SelectItem key={subject} value={subject}>{subject}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="edit-grade">Grade Level</Label>
              <Select value={lessonForm.grade_level} onValueChange={(value) => setLessonForm(prev => ({ ...prev, grade_level: value }))}>
                <SelectTrigger data-testid="edit-lesson-grade-select">
                  <SelectValue placeholder="Select grade level" />
                </SelectTrigger>
                <SelectContent>
                  {grades.map(grade => (
                    <SelectItem key={grade} value={grade}>{grade}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description *</Label>
              <Textarea
                id="edit-description"
                placeholder="Brief description of what students will learn..."
                value={lessonForm.description}
                onChange={(e) => setLessonForm(prev => ({ ...prev, description: e.target.value }))}
                required
                data-testid="edit-lesson-description-input"
              />
            </div>
            
            <div>
              <Label htmlFor="edit-content">Lesson Content *</Label>
              <Textarea
                id="edit-content"
                placeholder="Detailed lesson content, instructions, and materials..."
                value={lessonForm.content}
                onChange={(e) => setLessonForm(prev => ({ ...prev, content: e.target.value }))}
                required
                rows={6}
                data-testid="edit-lesson-content-input"
              />
            </div>
            
            <div>
              <Label>Accommodations</Label>
              <p className="text-sm text-gray-600 mb-3">Select accommodations for neurodiverse learners:</p>
              <div className="grid grid-cols-2 gap-2" data-testid="edit-accommodations-section">
                {availableAccommodations.map((accommodation) => (
                  <div key={accommodation} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-${accommodation}`}
                      checked={lessonForm.accommodations.includes(accommodation)}
                      onCheckedChange={(checked) => handleAccommodationChange(accommodation, checked)}
                      data-testid={`edit-accommodation-${accommodation.replace(/\s+/g, '-').toLowerCase()}`}
                    />
                    <Label htmlFor={`edit-${accommodation}`} className="text-sm">
                      {accommodation}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex space-x-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowEditLesson(false)}
                data-testid="cancel-edit-lesson-button"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !lessonForm.title || !lessonForm.description || !lessonForm.content}
                className="bg-blue-600 hover:bg-blue-700 text-white"
                data-testid="update-lesson-button"
              >
                {loading ? 'Updating...' : 'Update Lesson'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TeacherDashboard;