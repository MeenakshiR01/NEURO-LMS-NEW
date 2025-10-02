import React, { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

const LandingPage = ({ onShowAuth }) => {
  const [activeFeature, setActiveFeature] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    const interval = setInterval(() => {
      setActiveFeature((prev) => (prev + 1) % 4);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const features = [
    {
      icon: '🧠',
      title: 'AI-Powered Tutoring',
      description: 'Personalized learning with our autism-friendly AI assistant'
    },
    {
      icon: '📚',
      title: 'Adaptive Learning',
      description: 'Lessons that adapt to each student\'s unique learning style'
    },
    {
      icon: '🎯',
      title: 'Progress Tracking',
      description: 'Visual progress indicators and achievement rewards'
    },
    {
      icon: '👥',
      title: 'Family Connection',
      description: 'Parents and teachers collaborate for better outcomes'
    }
  ];

  const heroImages = [
    'https://images.unsplash.com/photo-1603354350317-6f7aaa5911c5?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHwxfHxjaGlsZHJlbiUyMGxlYXJuaW5nfGVufDB8fHx8MTc1OTMyMTA4N3ww&ixlib=rb-4.1.0&q=85',
    'https://images.unsplash.com/photo-1588072432836-e10032774350?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDk1Nzl8MHwxfHNlYXJjaHw0fHxjaGlsZHJlbiUyMGxlYXJuaW5nfGVufDB8fHx8MTc1OTMyMTA4N3ww&ixlib=rb-4.1.0&q=85',
    'https://images.pexels.com/photos/8386182/pexels-photo-8386182.jpeg'
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold text-xl">
              N
            </div>
            <span className="text-2xl font-bold playful-font text-gray-800">NeuroLMS</span>
          </div>
          <div className="flex items-center space-x-4">
            <Button 
              variant="outline" 
              onClick={onShowAuth}
              className="border-2 border-blue-500 text-blue-600 hover:bg-blue-50 rounded-xl px-6 py-2 font-medium transition-all duration-200"
              data-testid="login-button"
            >
              Login
            </Button>
            <Button 
              onClick={onShowAuth}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-xl px-6 py-2 font-medium shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
              data-testid="get-started-button"
            >
              Get Started
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className={`container mx-auto px-6 py-12 transition-all duration-1000 ${isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}>
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-8">
            <div className="space-y-4">
              <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-200 px-4 py-2 rounded-full font-medium">
                ✨ Autism-Friendly Learning Platform
              </Badge>
              <h1 className="text-5xl md:text-6xl font-bold leading-tight">
                <span className="playful-font bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                  Welcome to
                </span>
                <br />
                <span className="playful-font text-gray-800">
                  NeuroLMS
                </span>
              </h1>
              <p className="text-xl text-gray-600 leading-relaxed max-w-lg">
                A safe, fun, and personalized learning environment designed specifically for neurodiverse students and their families.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg"
                onClick={onShowAuth}
                className="bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-2xl px-8 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
                data-testid="start-learning-button"
              >
                🚀 Start Learning Today
              </Button>
              <Button 
                variant="outline"
                size="lg"
                className="border-2 border-gray-300 text-gray-700 hover:bg-gray-50 rounded-2xl px-8 py-4 text-lg font-semibold transition-all duration-200"
                data-testid="learn-more-button"
              >
                📖 Learn More
              </Button>
            </div>

            <div className="flex items-center space-x-6 pt-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">500+</div>
                <div className="text-sm text-gray-500">Happy Students</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">50+</div>
                <div className="text-sm text-gray-500">Expert Teachers</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-emerald-600">98%</div>
                <div className="text-sm text-gray-500">Satisfaction Rate</div>
              </div>
            </div>
          </div>

          {/* Hero Images */}
          <div className="relative">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-4">
                <div className="relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
                  <img 
                    src={heroImages[0]} 
                    alt="Child learning with tablet and colorful blocks"
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
                <div className="relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
                  <img 
                    src={heroImages[2]} 
                    alt="Autism awareness and support"
                    className="w-full h-32 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
              </div>
              <div className="pt-8">
                <div className="relative overflow-hidden rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 transform hover:scale-105">
                  <img 
                    src={heroImages[1]} 
                    alt="Diverse children in supportive classroom"
                    className="w-full h-56 object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
              </div>
            </div>
            
            {/* Floating Elements */}
            <div className="absolute -top-4 -left-4 w-16 h-16 bg-yellow-200 rounded-full gentle-float opacity-80"></div>
            <div className="absolute -bottom-6 -right-6 w-12 h-12 bg-pink-200 rounded-full gentle-bounce opacity-80"></div>
            <div className="absolute top-1/3 -right-8 w-8 h-8 bg-blue-200 rounded-full gentle-float opacity-80"></div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-16 mt-16">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <Badge className="bg-purple-100 text-purple-700 px-4 py-2 rounded-full font-medium mb-4">
              ✨ Our Features
            </Badge>
            <h2 className="text-4xl font-bold playful-font text-gray-800 mb-4">
              Designed for Every Learner
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Our platform provides specialized tools and features that support neurodiverse learning styles
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <Card 
                key={index}
                className={`p-6 text-center cursor-pointer transition-all duration-300 hover:shadow-lg border-2 ${
                  activeFeature === index 
                    ? 'border-blue-300 bg-blue-50 shadow-lg scale-105' 
                    : 'border-gray-100 hover:border-blue-200'
                }`}
                onClick={() => setActiveFeature(index)}
                data-testid={`feature-card-${index}`}
              >
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-xl font-semibold mb-2 text-gray-800">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-16 bg-gradient-to-r from-blue-50 to-purple-50">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-4xl font-bold playful-font text-gray-800 mb-8">
              About NeuroLMS
            </h2>
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="bg-white p-6 rounded-2xl shadow-lg">
                <div className="text-3xl mb-4">🎯</div>
                <h3 className="text-xl font-semibold mb-2">Our Mission</h3>
                <p className="text-gray-600">
                  To create an inclusive, supportive learning environment where every neurodiverse student can thrive and reach their full potential.
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-lg">
                <div className="text-3xl mb-4">👁️</div>
                <h3 className="text-xl font-semibold mb-2">Our Vision</h3>
                <p className="text-gray-600">
                  A world where neurodiversity is celebrated and every child has access to personalized, effective education.
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-lg">
                <div className="text-3xl mb-4">💝</div>
                <h3 className="text-xl font-semibold mb-2">Our Values</h3>
                <p className="text-gray-600">
                  Empathy, inclusion, innovation, and evidence-based approaches to support neurodiverse learners.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-16 bg-gradient-to-r from-blue-600 to-purple-700">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-4 playful-font">
            Ready to Start Your Learning Journey?
          </h2>
          <p className="text-xl text-blue-100 mb-8 max-w-2xl mx-auto">
            Join our supportive community of students, parents, and teachers dedicated to neurodiverse education.
          </p>
          <Button 
            size="lg"
            onClick={onShowAuth}
            className="bg-white text-blue-600 hover:bg-gray-50 rounded-2xl px-8 py-4 text-lg font-semibold shadow-lg hover:shadow-xl transform hover:scale-105 transition-all duration-200"
            data-testid="join-now-button"
          >
            🌟 Join NeuroLMS Today
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center text-white font-bold">
                  N
                </div>
                <span className="text-xl font-bold playful-font">NeuroLMS</span>
              </div>
              <p className="text-gray-400">
                Empowering neurodiverse learners through innovative, inclusive education technology.
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Platform</h3>
              <div className="space-y-2 text-gray-400">
                <div>Student Dashboard</div>
                <div>Teacher Tools</div>
                <div>Parent Portal</div>
                <div>AI Tutor</div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Support</h3>
              <div className="space-y-2 text-gray-400">
                <div>Help Center</div>
                <div>Accessibility</div>
                <div>Contact Us</div>
                <div>Community</div>
              </div>
            </div>
            <div>
              <h3 className="font-semibold mb-4">Resources</h3>
              <div className="space-y-2 text-gray-400">
                <div>Research</div>
                <div>Best Practices</div>
                <div>Webinars</div>
                <div>Blog</div>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2025 NeuroLMS. Made with ❤️ for neurodiverse learners.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;