import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { ScrollArea } from './ui/scroll-area';
import { Textarea } from './ui/textarea';
import { Slider } from './ui/slider';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';

const StudentDashboard = ({ user, onLogout }) => {
  const [chatMessages, setChatMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [lessons, setLessons] = useState([]);
  const [settings, setSettings] = useState({
    fontSize: 16,
    darkMode: false,
    ttsEnabled: true,
    ttsSpeed: 1,
    ttsVoice: 'default',
    focusMode: false,
    soundEffects: true,
    reducedMotion: false
  });
  const [badges] = useState([
    { name: 'First Lesson', icon: '🎓', earned: true },
    { name: 'Chat with AI', icon: '🤖', earned: true },
    { name: 'Daily Learner', icon: '⭐', earned: false },
    { name: 'Week Streak', icon: '🔥', earned: false }
  ]);

  const [ttsSupported, setTtsSupported] = useState(false);
  const [currentlyReading, setCurrentlyReading] = useState(null);
  const [todayFeeling, setTodayFeeling] = useState('');
  const [feelingNotes, setFeelingNotes] = useState('');
  const [showFeelingSelector, setShowFeelingSelector] = useState(false);

  const feelingEmojis = [
    { emoji: '😊', text: 'Happy', color: 'bg-green-100 text-green-700' },
    { emoji: '😐', text: 'Okay', color: 'bg-yellow-100 text-yellow-700' },
    { emoji: '😔', text: 'Sad', color: 'bg-blue-100 text-blue-700' },
    { emoji: '😠', text: 'Angry', color: 'bg-red-100 text-red-700' },
    { emoji: '😰', text: 'Worried', color: 'bg-purple-100 text-purple-700' },
    { emoji: '😴', text: 'Tired', color: 'bg-gray-100 text-gray-700' },
    { emoji: '🤗', text: 'Excited', color: 'bg-orange-100 text-orange-700' },
    { emoji: '😌', text: 'Calm', color: 'bg-teal-100 text-teal-700' }
  ];

  useEffect(() => {
    // Check if Text-to-Speech is supported
    if ('speechSynthesis' in window) {
      setTtsSupported(true);
    }
    fetchLessons();
    checkTodayFeeling();
  }, []);

  const checkTodayFeeling = async () => {
    try {
      const response = await axios.get('/student/my-feelings');
      const today = new Date().toISOString().split('T')[0];
      const todayFeel = response.data.find(f => f.date === today);
      if (todayFeel) {
        setTodayFeeling(todayFeel.feeling_emoji);
        setFeelingNotes(todayFeel.notes || '');
      }
    } catch (error) {
      console.error('Failed to fetch feelings');
    }
  };

  const saveDailyFeeling = async (emoji, text) => {
    try {
      await axios.post('/student/daily-feeling', {
        feeling_emoji: emoji,
        feeling_text: text,
        notes: feelingNotes
      });
      setTodayFeeling(emoji);
      setShowFeelingSelector(false);
      toast.success('Your feeling has been recorded! 😊');
    } catch (error) {
      toast.error('Failed to save feeling');
    }
  };

  const fetchLessons = async () => {
    try {
      const response = await axios.get('/student/assigned-lessons');
      setLessons(response.data);
    } catch (error) {
      console.error('Failed to fetch assigned lessons:', error);
      setLessons([]);
    }
  };

  const sendMessage = async () => {
    if (!currentMessage.trim()) return;
    
    const userMsg = { type: 'user', content: currentMessage, timestamp: new Date() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatLoading(true);
    
    try {
      const response = await axios.post('/ai-tutor/chat', null, {
        params: { message: currentMessage }
      });
      
      const aiMsg = { 
        type: 'ai', 
        content: response.data.response, 
        timestamp: new Date() 
      };
      setChatMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      const errorMsg = {
        type: 'ai',
        content: "Hi there! I'm your friendly AI tutor. I'm here to help you learn in a way that works best for you. What would you like to learn about today? 🌟",
        timestamp: new Date()
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setChatLoading(false);
      setCurrentMessage('');
    }
  };

  const speakText = (text, elementId = null) => {
    if (!ttsSupported || !settings.ttsEnabled) return;
    
    // Stop any current speech
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = settings.ttsSpeed;
    utterance.pitch = 1;
    
    utterance.onstart = () => {
      setCurrentlyReading(elementId);
    };
    
    utterance.onend = () => {
      setCurrentlyReading(null);
    };
    
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    window.speechSynthesis.cancel();
    setCurrentlyReading(null);
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${
      settings.darkMode ? 'bg-gray-900 text-white' : 'bg-gradient-to-br from-blue-50 to-purple-50 text-gray-900'
    }`} style={{ fontSize: `${settings.fontSize}px` }}>
      {/* Header */}
      <header className={`shadow-sm border-b transition-colors duration-200 ${
        settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'
      }`}>
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold playful-font">
                Hi {user.first_name}! 🌈
              </h1>
              <p className={settings.darkMode ? 'text-gray-300' : 'text-gray-600'}>
                Ready to learn something amazing today?
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-blue-100 text-blue-700 px-3 py-1">
                🎓 Student
              </Badge>
              <Button 
                onClick={onLogout}
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                data-testid="student-logout-button"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Welcome Section with Daily Feeling */}
        <div className="mb-8 space-y-4">
          <Card className={`border-l-4 border-l-blue-500 ${
            settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'
          }`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="text-4xl gentle-bounce">🎆</div>
                  <div>
                    <h2 className="text-xl font-semibold mb-1">Welcome to Your Learning Space!</h2>
                    <p className={settings.darkMode ? 'text-gray-300' : 'text-gray-600'}>
                      You have {lessons.length} lessons assigned. Ready to learn something new?
                    </p>
                  </div>
                </div>
                <div className="flex space-x-2">
                  {ttsSupported && (
                    <Button
                      onClick={() => speakText("Welcome to your learning space! Ready to learn something new today?", 'welcome')}
                      variant="outline"
                      size="sm"
                      className={currentlyReading === 'welcome' ? 'bg-yellow-100' : ''}
                      data-testid="speak-welcome-button"
                    >
                      {currentlyReading === 'welcome' ? '🔊' : '🎧'}
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Daily Feeling Tracker */}
          <Card className={`border-l-4 border-l-green-500 ${
            settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'
          }`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="text-3xl">{todayFeeling || '😊'}</div>
                  <div>
                    <h3 className="text-lg font-semibold mb-1">How are you feeling today?</h3>
                    <p className={settings.darkMode ? 'text-gray-300' : 'text-gray-600'}>
                      {todayFeeling ? 'Thanks for sharing! Your teacher can see how you\'re doing.' : 'Let us know how you\'re feeling today!'}
                    </p>
                  </div>
                </div>
                <Button
                  onClick={() => setShowFeelingSelector(true)}
                  className="bg-green-500 hover:bg-green-600 text-white"
                  data-testid="update-feeling-button"
                >
                  {todayFeeling ? 'Update Feeling' : 'Share Feeling'}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Feeling Selector Modal */}
          {showFeelingSelector && (
            <Card className={`${settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'} shadow-lg`}>
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4 text-center">How are you feeling today?</h3>
                <div className="grid grid-cols-4 gap-3 mb-4">
                  {feelingEmojis.map((feeling, index) => (
                    <button
                      key={index}
                      onClick={() => saveDailyFeeling(feeling.emoji, feeling.text)}
                      className={`p-3 rounded-lg text-center transition-all hover:scale-105 ${feeling.color} hover:shadow-md`}
                      data-testid={`feeling-${feeling.text.toLowerCase()}`}
                    >
                      <div className="text-2xl mb-1">{feeling.emoji}</div>
                      <div className="text-xs font-medium">{feeling.text}</div>
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <Label>Optional Notes (How was your day?):</Label>
                  <Textarea
                    placeholder="Tell us more about how you're feeling..."
                    value={feelingNotes}
                    onChange={(e) => setFeelingNotes(e.target.value)}
                    className="text-sm"
                    data-testid="feeling-notes-input"
                  />
                </div>
                <div className="flex space-x-2 mt-4">
                  <Button
                    onClick={() => setShowFeelingSelector(false)}
                    variant="outline"
                    className="flex-1"
                    data-testid="cancel-feeling-button"
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Progress & Badges */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className={settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
            <CardContent className="p-6 text-center">
              <div className="text-3xl mb-2">🏆</div>
              <h3 className="font-semibold mb-2">Your Badges</h3>
              <div className="flex flex-wrap justify-center gap-2">
                {badges.map((badge, index) => (
                  <Badge 
                    key={index} 
                    className={badge.earned ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-500'}
                    data-testid={`badge-${index}`}
                  >
                    {badge.icon} {badge.name}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
          
          <Card className={settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
            <CardContent className="p-6 text-center">
              <div className="text-3xl mb-2">📈</div>
              <h3 className="font-semibold mb-2">Progress</h3>
              <div className="w-full bg-gray-200 rounded-full h-3 mb-2">
                <div className="bg-blue-600 h-3 rounded-full" style={{ width: '60%' }}></div>
              </div>
              <p className={`text-sm ${settings.darkMode ? 'text-gray-300' : 'text-gray-600'}`}>3 of 5 lessons completed</p>
            </CardContent>
          </Card>
          
          <Card className={settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
            <CardContent className="p-6 text-center">
              <div className="text-3xl mb-2">⭐</div>
              <h3 className="font-semibold mb-2">Points</h3>
              <p className="text-2xl font-bold text-blue-600">285</p>
              <p className={`text-sm ${settings.darkMode ? 'text-gray-300' : 'text-gray-600'}`}>Keep learning to earn more!</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="lessons" className="space-y-6">
          <TabsList className={settings.darkMode ? 'bg-gray-800' : ''}>
            <TabsTrigger value="lessons" data-testid="lessons-tab">📚 My Lessons</TabsTrigger>
            <TabsTrigger value="ai-tutor" data-testid="ai-tutor-tab">🤖 AI Tutor</TabsTrigger>
            <TabsTrigger value="settings" data-testid="settings-tab">⚙️ Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="lessons">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lessons.map((lesson, index) => (
                <Card 
                  key={lesson.id} 
                  className={`cursor-pointer hover:shadow-lg transition-all duration-200 transform hover:scale-105 ${
                    settings.darkMode ? 'bg-gray-800 border-gray-700 hover:bg-gray-750' : 'bg-white hover:shadow-xl'
                  }`}
                  data-testid={`lesson-card-${index}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-3">
                      <div className="text-2xl">📚</div>
                      {ttsSupported && (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            speakText(`${lesson.title}. ${lesson.description}`, `lesson-${lesson.id}`);
                          }}
                          variant="outline"
                          size="sm"
                          className={currentlyReading === `lesson-${lesson.id}` ? 'bg-yellow-100' : ''}
                          data-testid={`speak-lesson-${index}`}
                        >
                          {currentlyReading === `lesson-${lesson.id}` ? '🔊' : '🎧'}
                        </Button>
                      )}
                    </div>
                    <h3 className="font-semibold mb-2">{lesson.title}</h3>
                    <p className={`text-sm mb-3 ${settings.darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      {lesson.description}
                    </p>
                    <Badge className="bg-blue-100 text-blue-700 text-xs">
                      {lesson.subject}
                    </Badge>
                  </CardContent>
                </Card>
              ))}
              
              {lessons.length === 0 && (
                <div className="col-span-full text-center py-12" data-testid="no-lessons">
                  <div className="text-4xl mb-4">📚</div>
                  <p className={settings.darkMode ? 'text-gray-300' : 'text-gray-600'}>
                    No lessons available yet. Your teacher will assign some soon!
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="ai-tutor">
            <Card className={settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span className="text-2xl gentle-bounce">🤖</span>
                  <span>AI Tutor Chat</span>
                  {ttsSupported && currentlyReading && (
                    <Button onClick={stopSpeaking} variant="outline" size="sm" data-testid="stop-speaking-button">
                      🔇 Stop
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <ScrollArea className="h-96 border rounded-lg p-4" data-testid="chat-messages">
                    {chatMessages.length === 0 ? (
                      <div className="text-center py-8">
                        <div className="text-4xl mb-4 gentle-float">🌟</div>
                        <p className={settings.darkMode ? 'text-gray-300' : 'text-gray-600'}>
                          Hi! I'm your AI tutor. Ask me anything about your lessons or if you need help!
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {chatMessages.map((msg, index) => (
                          <div 
                            key={index}
                            className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                            data-testid={`chat-message-${index}`}
                          >
                            <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                              msg.type === 'user'
                                ? 'bg-blue-500 text-white'
                                : settings.darkMode
                                ? 'bg-gray-700 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}>
                              <p>{msg.content}</p>
                              {msg.type === 'ai' && ttsSupported && (
                                <Button
                                  onClick={() => speakText(msg.content, `chat-${index}`)}
                                  variant="ghost"
                                  size="sm"
                                  className="mt-2 p-1 h-6 w-6"
                                  data-testid={`speak-message-${index}`}
                                >
                                  🎧
                                </Button>
                              )}
                            </div>
                          </div>
                        ))}
                        {chatLoading && (
                          <div className="flex justify-start">
                            <div className={`px-4 py-2 rounded-lg ${
                              settings.darkMode ? 'bg-gray-700' : 'bg-gray-100'
                            }`}>
                              <div className="loading-spinner"></div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </ScrollArea>
                  
                  <div className="flex space-x-2">
                    <Input
                      placeholder="Ask your AI tutor anything..."
                      value={currentMessage}
                      onChange={(e) => setCurrentMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                      disabled={chatLoading}
                      data-testid="chat-input"
                    />
                    <Button 
                      onClick={sendMessage} 
                      disabled={chatLoading || !currentMessage.trim()}
                      data-testid="send-message-button"
                    >
                      {chatLoading ? 'Sending...' : '➤ Send'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className={settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
                <CardHeader>
                  <CardTitle>🎨 Visual Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <Label>Font Size: {settings.fontSize}px</Label>
                    <Slider
                      value={[settings.fontSize]}
                      onValueChange={(value) => setSettings(prev => ({ ...prev, fontSize: value[0] }))}
                      min={12}
                      max={24}
                      step={2}
                      className="mt-2"
                      data-testid="font-size-slider"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label>Dark Mode</Label>
                    <Switch
                      checked={settings.darkMode}
                      onCheckedChange={(checked) => setSettings(prev => ({ ...prev, darkMode: checked }))}
                      data-testid="dark-mode-toggle"
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label>Reduced Motion</Label>
                    <Switch
                      checked={settings.reducedMotion}
                      onCheckedChange={(checked) => setSettings(prev => ({ ...prev, reducedMotion: checked }))}
                      data-testid="reduced-motion-toggle"
                    />
                  </div>
                </CardContent>
              </Card>
              
              <Card className={settings.darkMode ? 'bg-gray-800 border-gray-700' : 'bg-white'}>
                <CardHeader>
                  <CardTitle>🎧 Audio Settings</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex items-center justify-between">
                    <Label>Text-to-Speech</Label>
                    <Switch
                      checked={settings.ttsEnabled && ttsSupported}
                      onCheckedChange={(checked) => setSettings(prev => ({ ...prev, ttsEnabled: checked }))}
                      disabled={!ttsSupported}
                      data-testid="tts-toggle"
                    />
                  </div>
                  
                  {ttsSupported ? (
                    <>
                      <div>
                        <Label>Speech Speed: {settings.ttsSpeed.toFixed(1)}x</Label>
                        <Slider
                          value={[settings.ttsSpeed]}
                          onValueChange={(value) => setSettings(prev => ({ ...prev, ttsSpeed: value[0] }))}
                          min={0.5}
                          max={2}
                          step={0.1}
                          className="mt-2"
                          disabled={!settings.ttsEnabled}
                          data-testid="tts-speed-slider"
                        />
                      </div>
                      
                      <div>
                        <Label>Test Speech</Label>
                        <Button
                          onClick={() => speakText('Hello! This is how text to speech sounds.')}
                          className="mt-2 w-full"
                          disabled={!settings.ttsEnabled}
                          data-testid="test-tts-button"
                        >
                          🎧 Test Voice
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className={`text-sm ${settings.darkMode ? 'text-gray-400' : 'text-gray-500'}`}>
                      Text-to-speech is not supported in your browser.
                    </p>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <Label>Sound Effects</Label>
                    <Switch
                      checked={settings.soundEffects}
                      onCheckedChange={(checked) => setSettings(prev => ({ ...prev, soundEffects: checked }))}
                      data-testid="sound-effects-toggle"
                    />
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default StudentDashboard;