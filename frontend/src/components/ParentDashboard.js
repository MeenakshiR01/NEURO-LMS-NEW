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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Progress } from './ui/progress';
import { toast } from 'sonner';

const ParentDashboard = ({ user, onLogout }) => {
  const [children, setChildren] = useState([]);
  const [showAddChild, setShowAddChild] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectedChild, setSelectedChild] = useState(children[0] || null);
  
  const [childForm, setChildForm] = useState({
    name: '',
    age: '',
    grade: '',
    diagnosis: '',
    iep_goals: '',
    sensory_profile: '',
    behavioral_triggers: '',
    interests: '',
    emergency_contact: '',
    medications: '',
    communication_preferences: ''
  });

  const [observations, setObservations] = useState([
    {
      id: '1',
      date: '2025-01-12',
      type: 'Behavioral',
      note: 'Emma showed great focus during math activities today. She used her fidget toy and completed all problems.',
      mood: 'positive'
    },
    {
      id: '2',
      date: '2025-01-11',
      type: 'Academic',
      note: 'Needed extra time for reading comprehension but showed improvement with visual supports.',
      mood: 'neutral'
    }
  ]);

  const grades = ['Pre-K', 'K', '1st', '2nd', '3rd', '4th', '5th', '6th'];

  useEffect(() => {
    fetchMyChildren();
  }, []);

  const fetchMyChildren = async () => {
    try {
      const response = await axios.get('/parent/my-children');
      setChildren(response.data);
      if (response.data.length > 0 && !selectedChild) {
        setSelectedChild(response.data[0]);
      }
    } catch (error) {
      console.error('Failed to fetch children');
    }
  };

  const handleAddChild = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      await axios.post('/parent/add-child', {
        name: childForm.name,
        age: parseInt(childForm.age),
        grade: childForm.grade,
        diagnosis: childForm.diagnosis,
        iep_goals: childForm.iep_goals,
        sensory_profile: childForm.sensory_profile,
        interests: childForm.interests
      });
      
      toast.success('Child profile submitted for admin approval!');
      setShowAddChild(false);
      setChildForm({
        name: '',
        age: '',
        grade: '',
        diagnosis: '',
        iep_goals: '',
        sensory_profile: '',
        behavioral_triggers: '',
        interests: '',
        emergency_contact: '',
        medications: '',
        communication_preferences: ''
      });
      fetchMyChildren(); // Refresh the children list
    } catch (error) {
      toast.error('Failed to submit child profile');
    } finally {
      setLoading(false);
    }
  };

  const addObservation = () => {
    const newObservation = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      type: 'Home',
      note: '',
      mood: 'neutral'
    };
    setObservations(prev => [newObservation, ...prev]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 playful-font">
                Parent Dashboard 👨‍👩‍👧‍👦
              </h1>
              <p className="text-gray-600">Welcome back, {user.first_name}!</p>
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-purple-100 text-purple-700 px-3 py-1">
                👨‍👩‍👧‍👦 Parent
              </Badge>
              <Button 
                onClick={onLogout}
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                data-testid="parent-logout-button"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Child Selector */}
        {children.length > 0 && (
          <div className="mb-6" data-testid="child-selector-section">
            <Label className="text-base font-medium mb-2 block">Viewing Progress For:</Label>
            <div className="flex items-center space-x-4">
              <Select value={selectedChild?.id || ''} onValueChange={(value) => {
                const child = children.find(c => c.id === value);
                setSelectedChild(child);
              }}>
                <SelectTrigger className="w-64" data-testid="child-selector">
                  <SelectValue placeholder="Select a child" />
                </SelectTrigger>
                <SelectContent>
                  {children.map(child => (
                    <SelectItem key={child.id} value={child.id}>
                      {child.name} ({child.age} years, {child.grade})
                      {child.is_approved ? ' ✅ Approved' : ' ⏳ Pending'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button 
                onClick={() => setShowAddChild(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white"
                data-testid="add-child-button"
              >
                ➕ Add Child
              </Button>
            </div>
          </div>
        )}

        {selectedChild ? (
          <>
            {/* Child Overview */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Status</p>
                      <p className="text-lg font-bold text-gray-900">
                        {selectedChild.is_approved ? '✅ Approved' : '⏳ Pending Approval'}
                      </p>
                    </div>
                    <div className="text-3xl">📋</div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-green-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Age & Grade</p>
                      <p className="text-lg font-bold text-gray-900">{selectedChild.age} years, {selectedChild.grade}</p>
                    </div>
                    <div className="text-3xl">🎓</div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-yellow-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Diagnosis</p>
                      <p className="text-sm font-semibold text-gray-900">{selectedChild.diagnosis}</p>
                    </div>
                    <div className="text-3xl">🩺</div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="border-l-4 border-l-purple-500">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Student Login</p>
                      {selectedChild.is_approved && selectedChild.student_email ? (
                        <p className="text-sm font-semibold text-gray-900">Ready!</p>
                      ) : (
                        <p className="text-sm text-gray-500">Not available</p>
                      )}
                    </div>
                    <div className="text-3xl">🔑</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Tabs defaultValue="progress" className="space-y-6">
              <TabsList>
                <TabsTrigger value="progress" data-testid="progress-tab">📈 Progress</TabsTrigger>
                <TabsTrigger value="observations" data-testid="observations-tab">📝 Observations</TabsTrigger>
                <TabsTrigger value="profile" data-testid="profile-tab">👤 Child Profile</TabsTrigger>
                <TabsTrigger value="communication" data-testid="communication-tab">💬 Messages</TabsTrigger>
              </TabsList>

              <TabsContent value="progress">
                <div className="grid md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>📊 Weekly Progress</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Math Skills</span>
                          <span className="text-sm text-gray-600">85%</span>
                        </div>
                        <Progress value={85} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Reading Comprehension</span>
                          <span className="text-sm text-gray-600">72%</span>
                        </div>
                        <Progress value={72} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Social Skills</span>
                          <span className="text-sm text-gray-600">78%</span>
                        </div>
                        <Progress value={78} className="h-2" />
                      </div>
                      <div>
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm font-medium">Communication</span>
                          <span className="text-sm text-gray-600">90%</span>
                        </div>
                        <Progress value={90} className="h-2" />
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle>🎯 Recent Achievements</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                        <div className="text-2xl">🏆</div>
                        <div>
                          <p className="font-medium text-green-800">Math Milestone</p>
                          <p className="text-sm text-green-600">Completed addition with carrying</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                        <div className="text-2xl">📚</div>
                        <div>
                          <p className="font-medium text-blue-800">Reading Goal</p>
                          <p className="text-sm text-blue-600">Read 5 books this month</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
                        <div className="text-2xl">🤝</div>
                        <div>
                          <p className="font-medium text-purple-800">Social Success</p>
                          <p className="text-sm text-purple-600">Great peer interaction in group work</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="observations">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>📝 Home & School Observations</CardTitle>
                    <Button onClick={addObservation} className="bg-purple-600 hover:bg-purple-700 text-white" data-testid="add-observation-button">
                      ➕ Add Observation
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {observations.map((obs, index) => (
                      <Card key={obs.id} className="border-l-4 border-l-gray-300" data-testid={`observation-${index}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center space-x-2">
                              <Badge className={obs.type === 'Home' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}>
                                {obs.type}
                              </Badge>
                              <span className="text-sm text-gray-600">{obs.date}</span>
                            </div>
                            <div className="text-lg">
                              {obs.mood === 'positive' && '😊'}
                              {obs.mood === 'neutral' && '😐'}
                              {obs.mood === 'negative' && '😔'}
                            </div>
                          </div>
                          <p className="text-gray-700">{obs.note}</p>
                          {obs.note === '' && (
                            <Textarea
                              placeholder="Add your observation here..."
                              className="mt-2"
                              data-testid={`observation-input-${index}`}
                            />
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="profile">
                <Card>
                  <CardHeader>
                    <CardTitle>👤 {selectedChild.name}'s Profile</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg mb-3">Basic Information</h3>
                        <div>
                          <Label className="font-medium">Age:</Label>
                          <p className="text-gray-700">{selectedChild.age} years old</p>
                        </div>
                        <div>
                          <Label className="font-medium">Grade:</Label>
                          <p className="text-gray-700">{selectedChild.grade}</p>
                        </div>
                        <div>
                          <Label className="font-medium">Diagnosis:</Label>
                          <p className="text-gray-700">{selectedChild.diagnosis}</p>
                        </div>
                        <div>
                          <Label className="font-medium">Approval Status:</Label>
                          <p className={`font-semibold ${selectedChild.is_approved ? 'text-green-700' : 'text-yellow-700'}`}>
                            {selectedChild.is_approved ? '✅ Approved by Admin' : '⏳ Pending Admin Approval'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <h3 className="font-semibold text-lg mb-3">Support Information</h3>
                        <div>
                          <Label className="font-medium">IEP Goals:</Label>
                          <p className="text-gray-700">{selectedChild.iep_goals || 'Not provided'}</p>
                        </div>
                        <div>
                          <Label className="font-medium">Sensory Profile:</Label>
                          <p className="text-gray-700">{selectedChild.sensory_profile || 'Not provided'}</p>
                        </div>
                        <div>
                          <Label className="font-medium">Interests:</Label>
                          <p className="text-gray-700">{selectedChild.interests || 'Not provided'}</p>
                        </div>
                        
                        {selectedChild.is_approved && selectedChild.student_email && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
                            <Label className="font-medium text-green-800">Student Login Credentials:</Label>
                            <div className="mt-2 space-y-1">
                              <p className="text-sm"><span className="font-medium">Email:</span> {selectedChild.student_email}</p>
                              <p className="text-sm"><span className="font-medium">Password:</span> {selectedChild.student_password}</p>
                              <p className="text-xs text-green-600 mt-2">Your child can now login to the student dashboard using these credentials!</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <Button className="bg-purple-600 hover:bg-purple-700 text-white" data-testid="edit-profile-button">
                      ✏️ Edit Profile
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="communication">
                <Card>
                  <CardHeader>
                    <CardTitle>💬 Messages with {selectedChild.teacher}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-center py-12" data-testid="messages-section">
                      <div className="text-4xl mb-4">💬</div>
                      <p className="text-gray-600 mb-4">No messages yet</p>
                      <Button className="bg-purple-600 hover:bg-purple-700 text-white" data-testid="send-message-button">
                        Send Message to Teacher
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        ) : (
          /* No Children State */
          <Card className="text-center py-16" data-testid="no-children-state">
            <CardContent>
              <div className="text-6xl mb-6">👶</div>
              <h2 className="text-2xl font-bold mb-4">Add Your Child's Profile</h2>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Get started by adding your child's information so we can provide personalized learning experiences.
              </p>
              <Button 
                onClick={() => setShowAddChild(true)}
                className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 text-lg"
                data-testid="first-child-button"
              >
                ➕ Add My Child
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Add Child Modal */}
      <Dialog open={showAddChild} onOpenChange={setShowAddChild}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="add-child-modal">
          <DialogHeader>
            <DialogTitle>Add Child Profile</DialogTitle>
          </DialogHeader>
          
          <form onSubmit={handleAddChild} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="childName">Child's Full Name *</Label>
                <Input
                  id="childName"
                  placeholder="e.g., Emma Johnson"
                  value={childForm.name}
                  onChange={(e) => setChildForm(prev => ({ ...prev, name: e.target.value }))}
                  required
                  data-testid="child-name-input"
                />
              </div>
              <div>
                <Label htmlFor="childAge">Age *</Label>
                <Input
                  id="childAge"
                  type="number"
                  placeholder="8"
                  value={childForm.age}
                  onChange={(e) => setChildForm(prev => ({ ...prev, age: e.target.value }))}
                  required
                  data-testid="child-age-input"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="grade">Grade Level</Label>
              <Select value={childForm.grade} onValueChange={(value) => setChildForm(prev => ({ ...prev, grade: value }))}>
                <SelectTrigger data-testid="child-grade-select">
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
              <Label htmlFor="diagnosis">Diagnosis/Condition</Label>
              <Input
                id="diagnosis"
                placeholder="e.g., Autism Spectrum Disorder, ADHD, etc."
                value={childForm.diagnosis}
                onChange={(e) => setChildForm(prev => ({ ...prev, diagnosis: e.target.value }))}
                data-testid="child-diagnosis-input"
              />
            </div>
            
            <div>
              <Label htmlFor="iepGoals">IEP Goals (if applicable)</Label>
              <Textarea
                id="iepGoals"
                placeholder="Current IEP goals and objectives..."
                value={childForm.iep_goals}
                onChange={(e) => setChildForm(prev => ({ ...prev, iep_goals: e.target.value }))}
                data-testid="child-iep-input"
              />
            </div>
            
            <div>
              <Label htmlFor="sensoryProfile">Sensory Profile</Label>
              <Textarea
                id="sensoryProfile"
                placeholder="Sensory preferences, triggers, helpful strategies..."
                value={childForm.sensory_profile}
                onChange={(e) => setChildForm(prev => ({ ...prev, sensory_profile: e.target.value }))}
                data-testid="child-sensory-input"
              />
            </div>
            
            <div>
              <Label htmlFor="interests">Interests & Motivators</Label>
              <Textarea
                id="interests"
                placeholder="What does your child enjoy? Special interests, favorite activities..."
                value={childForm.interests}
                onChange={(e) => setChildForm(prev => ({ ...prev, interests: e.target.value }))}
                data-testid="child-interests-input"
              />
            </div>
            
            <div className="flex space-x-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setShowAddChild(false)}
                data-testid="cancel-child-button"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={loading || !childForm.name || !childForm.age}
                className="bg-purple-600 hover:bg-purple-700 text-white"
                data-testid="save-child-button"
              >
                {loading ? 'Submitting...' : 'Submit for Approval'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ParentDashboard;