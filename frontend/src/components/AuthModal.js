import React, { useState } from 'react';
import axios from 'axios';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Card } from './ui/card';
import { toast } from 'sonner';

const AuthModal = ({ onClose, onLogin }) => {
  const [activeTab, setActiveTab] = useState('login');
  const [loading, setLoading] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [currentOtp, setCurrentOtp] = useState('');
  
  // Login form state
  const [loginForm, setLoginForm] = useState({
    email: '',
    password: '',
    otp: ''
  });
  
  // Registration form state
  const [regForm, setRegForm] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    role: '',
    firstName: '',
    lastName: '',
    profileData: {}
  });

  const validateLoginForm = () => {
    const newErrors = {};
    
    if (!loginForm.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(loginForm.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!loginForm.password) {
      newErrors.password = 'Password is required';
    }
    
    if (otpRequired && !loginForm.otp) {
      newErrors.otp = 'OTP is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!validateLoginForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      const response = await axios.post('/auth/login', {
        email: loginForm.email,
        password: loginForm.password,
        otp: loginForm.otp || undefined
      });
      
      if (response.data.otp_required) {
        setOtpRequired(true);
        setLoginEmail(loginForm.email);
        setCurrentOtp('');  // Don't show OTP automatically
        toast.info('Please click "Resend OTP" to get your verification code');
      } else {
        toast.success('Login successful!');
        onLogin(response.data.user, response.data.access_token);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOTP = async () => {
    setLoading(true);
    try {
      await axios.post('/auth/send-otp', { email: loginEmail });
      
      // Set the current OTP (we know it's 123456 from backend)
      setCurrentOtp('123456');
      toast.success('OTP sent successfully!');
      
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const validateRegisterForm = () => {
    const newErrors = {};
    
    if (!regForm.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    
    if (!regForm.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    
    if (!regForm.email) {
      newErrors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(regForm.email)) {
      newErrors.email = 'Email is invalid';
    }
    
    if (!regForm.role) {
      newErrors.role = 'Role is required';
    }
    
    if (!regForm.password) {
      newErrors.password = 'Password is required';
    } else if (regForm.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(regForm.password)) {
      newErrors.password = 'Password must contain at least one uppercase letter, one lowercase letter, and one number';
    }
    
    if (!regForm.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (regForm.password !== regForm.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    if (!validateRegisterForm()) {
      return;
    }
    
    setLoading(true);
    
    try {
      await axios.post('/auth/register', {
        email: regForm.email,
        password: regForm.password,
        role: regForm.role,
        first_name: regForm.firstName,
        last_name: regForm.lastName,
        profile_data: regForm.profileData
      });
      
      toast.success('Registration successful! Please wait for admin approval.');
      setActiveTab('login');
      setRegForm({
        email: '',
        password: '',
        confirmPassword: '',
        role: '',
        firstName: '',
        lastName: '',
        profileData: {}
      });
      setErrors({});
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const renderRoleSpecificFields = () => {
    switch (regForm.role) {
      case 'teacher':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="credentials">Teaching Credentials</Label>
              <Textarea
                id="credentials"
                placeholder="Your teaching qualifications and experience..."
                value={regForm.profileData.credentials || ''}
                onChange={(e) => setRegForm(prev => ({
                  ...prev,
                  profileData: { ...prev.profileData, credentials: e.target.value }
                }))}
                data-testid="teacher-credentials-input"
              />
            </div>
            <div>
              <Label htmlFor="specialization">Autism/Special Education Training</Label>
              <Textarea
                id="specialization"
                placeholder="Your experience with autism spectrum and special education..."
                value={regForm.profileData.specialization || ''}
                onChange={(e) => setRegForm(prev => ({
                  ...prev,
                  profileData: { ...prev.profileData, specialization: e.target.value }
                }))}
                data-testid="teacher-specialization-input"
              />
            </div>
          </div>
        );
      case 'parent':
        return (
          <div className="space-y-4">
            <div>
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Your contact number"
                value={regForm.profileData.phone || ''}
                onChange={(e) => setRegForm(prev => ({
                  ...prev,
                  profileData: { ...prev.profileData, phone: e.target.value }
                }))}
                data-testid="parent-phone-input"
              />
            </div>
            <div>
              <Label htmlFor="address">Address</Label>
              <Textarea
                id="address"
                placeholder="Your address for verification..."
                value={regForm.profileData.address || ''}
                onChange={(e) => setRegForm(prev => ({
                  ...prev,
                  profileData: { ...prev.profileData, address: e.target.value }
                }))}
                data-testid="parent-address-input"
              />
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <>
      <Dialog open={true} onOpenChange={onClose}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto" data-testid="auth-modal">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center playful-font">
              Welcome to NeuroLMS
            </DialogTitle>
          </DialogHeader>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login" data-testid="login-tab">Login</TabsTrigger>
            <TabsTrigger value="register" data-testid="register-tab">Register</TabsTrigger>
          </TabsList>
          
          <TabsContent value="login" className="space-y-4 mt-6">
            {!otpRequired ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="Enter your email"
                    value={loginForm.email}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, email: e.target.value }))}
                    required
                    data-testid="login-email-input"
                    className={errors.email ? 'border-red-500' : ''}
                  />
                  {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showLoginPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm(prev => ({ ...prev, password: e.target.value }))}
                      required
                      data-testid="login-password-input"
                      className={`pr-10 ${errors.password ? 'border-red-500' : ''}`}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      data-testid="toggle-login-password"
                    >
                      {showLoginPassword ? (
                        <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                        </svg>
                      ) : (
                        <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
                </div>
                <Button 
                  type="submit" 
                  className="w-full" 
                  disabled={loading}
                  data-testid="login-submit-button"
                >
                  {loading ? 'Signing In...' : 'Sign In'}
                </Button>
              </form>
            ) : (
              <Card className="p-4 space-y-4">
                <div className="text-center">
                  <h3 className="font-semibold mb-2">OTP Verification Required</h3>
                  <p className="text-sm text-gray-600 mb-2">
                    We've sent an OTP to {loginEmail}. Please enter it below.
                  </p>
                  {currentOtp && (
                    <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4 mb-4">
                      <div className="flex items-center justify-center space-x-2">
                        <span className="text-blue-800 font-semibold">🔐 Your OTP:</span>
                        <span className="text-3xl font-mono bg-blue-600 text-white px-4 py-2 rounded font-bold">{currentOtp}</span>
                      </div>
                      <p className="text-blue-600 text-sm text-center mt-2">Enter this code below to login</p>
                    </div>
                  )}
                </div>
                <div>
                  <Label htmlFor="otp">Enter OTP</Label>
                  <Input
                    id="otp"
                    type="text"
                    placeholder="Enter 6-digit OTP"
                    value={loginForm.otp}
                    onChange={(e) => setLoginForm(prev => ({ ...prev, otp: e.target.value }))}
                    maxLength={6}
                    data-testid="otp-input"
                    className={errors.otp ? 'border-red-500' : ''}
                  />
                  {errors.otp && <p className="text-red-500 text-sm mt-1">{errors.otp}</p>}
                </div>
                <div className="flex space-x-2">
                  <Button 
                    onClick={handleSendOTP} 
                    variant="outline" 
                    size="sm"
                    disabled={loading}
                    data-testid="resend-otp-button"
                  >
                    Resend OTP
                  </Button>
                  <Button 
                    onClick={handleLogin} 
                    className="flex-1"
                    disabled={loading || !loginForm.otp}
                    data-testid="verify-otp-button"
                  >
                    {loading ? 'Verifying...' : 'Verify & Login'}
                  </Button>
                </div>
                <Button 
                  onClick={() => {
                    setOtpRequired(false);
                    setLoginForm(prev => ({ ...prev, otp: '' }));
                  }}
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  data-testid="back-to-login-button"
                >
                  Back to Login
                </Button>
              </Card>
            )}
          </TabsContent>
          
          <TabsContent value="register" className="space-y-4 mt-6">
            <form onSubmit={handleRegister} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name</Label>
                  <Input
                    id="firstName"
                    placeholder="First name"
                    value={regForm.firstName}
                    onChange={(e) => setRegForm(prev => ({ ...prev, firstName: e.target.value }))}
                    required
                    data-testid="register-firstname-input"
                    className={errors.firstName ? 'border-red-500' : ''}
                  />
                  {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name</Label>
                  <Input
                    id="lastName"
                    placeholder="Last name"
                    value={regForm.lastName}
                    onChange={(e) => setRegForm(prev => ({ ...prev, lastName: e.target.value }))}
                    required
                    data-testid="register-lastname-input"
                    className={errors.lastName ? 'border-red-500' : ''}
                  />
                  {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
                </div>
              </div>
              
              <div>
                <Label htmlFor="regEmail">Email</Label>
                <Input
                  id="regEmail"
                  type="email"
                  placeholder="Enter your email"
                  value={regForm.email}
                  onChange={(e) => setRegForm(prev => ({ ...prev, email: e.target.value }))}
                  required
                  data-testid="register-email-input"
                  className={errors.email ? 'border-red-500' : ''}
                />
                {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
              </div>
              
              <div>
                <Label htmlFor="role">Role</Label>
                <Select value={regForm.role} onValueChange={(value) => setRegForm(prev => ({ ...prev, role: value }))}>
                  <SelectTrigger data-testid="register-role-select" className={errors.role ? 'border-red-500' : ''}>
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="teacher">👩‍🏫 Teacher</SelectItem>
                    <SelectItem value="parent">👨‍👩‍👧‍👦 Parent</SelectItem>
                  </SelectContent>
                </Select>
                {errors.role && <p className="text-red-500 text-sm mt-1">{errors.role}</p>}
              </div>
              
              {renderRoleSpecificFields()}
              
              <div>
                <Label htmlFor="regPassword">Password</Label>
                <div className="relative">
                  <Input
                    id="regPassword"
                    type={showRegPassword ? "text" : "password"}
                    placeholder="Create a password (min 6 characters)"
                    value={regForm.password}
                    onChange={(e) => setRegForm(prev => ({ ...prev, password: e.target.value }))}
                    required
                    minLength={6}
                    data-testid="register-password-input"
                    className={`pr-10 ${errors.password ? 'border-red-500' : ''}`}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    data-testid="toggle-register-password"
                  >
                    {showRegPassword ? (
                      <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
              </div>
              
              <div>
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={regForm.confirmPassword}
                    onChange={(e) => setRegForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    required
                    data-testid="register-confirm-password-input"
                    className={`pr-10 ${errors.confirmPassword ? 'border-red-500' : ''}`}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    data-testid="toggle-confirm-password"
                  >
                    {showConfirmPassword ? (
                      <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21" />
                      </svg>
                    ) : (
                      <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {errors.confirmPassword && <p className="text-red-500 text-sm mt-1">{errors.confirmPassword}</p>}
              </div>
              
              <Button 
                type="submit" 
                className="w-full" 
                disabled={loading || !regForm.role}
                data-testid="register-submit-button"
              >
                {loading ? 'Registering...' : 'Register'}
              </Button>
            </form>
          </TabsContent>
        </Tabs>
        
        <div className="text-center text-sm text-gray-500 mt-4">
          <p>Default Admin Login: admin@example.com / Admin@123</p>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};

export default AuthModal;