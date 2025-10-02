import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { toast } from 'sonner';

const AdminDashboard = ({ user, onLogout }) => {
  const [users, setUsers] = useState([]);
  const [pendingApprovals, setPendingApprovals] = useState([]);
  const [stats, setStats] = useState({ total: 0, teachers: 0, parents: 0, students: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUsers();
    fetchPendingChildren();
  }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/admin/users');
      const allUsers = response.data;
      setUsers(allUsers);
      
      const pending = allUsers.filter(u => !u.is_approved && u.role !== 'admin');
      setPendingApprovals(pending);
      
      setStats({
        total: allUsers.length,
        teachers: allUsers.filter(u => u.role === 'teacher').length,
        parents: allUsers.filter(u => u.role === 'parent').length,
        students: allUsers.filter(u => u.role === 'student').length
      });
    } catch (error) {
      toast.error('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const approveUser = async (userId) => {
    try {
      await axios.post(`/admin/approve-user/${userId}`);
      toast.success('User approved successfully');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to approve user');
    }
  };

  const rejectUser = async (userId) => {
    if (window.confirm('Are you sure you want to reject and remove this user? This action cannot be undone.')) {
      try {
        await axios.post(`/admin/reject-user/${userId}`);
        toast.success('User rejected and removed successfully');
        fetchUsers();
      } catch (error) {
        toast.error('Failed to reject user');
      }
    }
  };

  const [selectedUserDetails, setSelectedUserDetails] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [pendingChildren, setPendingChildren] = useState([]);

  const fetchPendingChildren = async () => {
    try {
      const response = await axios.get('/admin/pending-children');
      setPendingChildren(response.data);
    } catch (error) {
      console.error('Failed to fetch pending children');
    }
  };

  const approveChild = async (childId) => {
    try {
      const response = await axios.post(`/admin/approve-child/${childId}`);
      toast.success(`Child approved! Login: ${response.data.student_email} / ${response.data.student_password}`);
      fetchPendingChildren();
      fetchUsers(); // Refresh users to show new student
    } catch (error) {
      toast.error('Failed to approve child');
    }
  };

  const rejectChild = async (childId) => {
    if (window.confirm('Are you sure you want to reject this child profile? This action cannot be undone.')) {
      try {
        await axios.post(`/admin/reject-child/${childId}`);
        toast.success('Child profile rejected and removed');
        fetchPendingChildren();
      } catch (error) {
        toast.error('Failed to reject child');
      }
    }
  };

  const viewUserDetails = async (userId) => {
    try {
      const response = await axios.get(`/admin/user-details/${userId}`);
      setSelectedUserDetails(response.data);
      setShowDetailsModal(true);
    } catch (error) {
      toast.error('Failed to fetch user details');
    }
  };

  const StatCard = ({ title, value, icon, color }) => (
    <Card className={`border-l-4 ${color} hover:shadow-lg transition-all duration-200`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          </div>
          <div className="text-3xl">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 playful-font">Admin Dashboard</h1>
              <p className="text-gray-600">Welcome back, {user.first_name}!</p>
            </div>
            <div className="flex items-center space-x-4">
              <Badge className="bg-red-100 text-red-700 px-3 py-1">
                🔴 Admin Access
              </Badge>
              <Button 
                onClick={onLogout}
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50"
                data-testid="admin-logout-button"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="p-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" data-testid="admin-stats-section">
          <StatCard
            title="Total Users"
            value={stats.total}
            icon="👥"
            color="border-l-blue-500"
          />
          <StatCard
            title="Teachers"
            value={stats.teachers}
            icon="👩‍🏫"
            color="border-l-green-500"
          />
          <StatCard
            title="Parents"
            value={stats.parents}
            icon="👨‍👩‍👧‍👦"
            color="border-l-purple-500"
          />
          <StatCard
            title="Students"
            value={stats.students}
            icon="🎓"
            color="border-l-yellow-500"
          />
        </div>

        {/* Pending Approvals Alert */}
        {pendingApprovals.length > 0 && (
          <Card className="mb-8 border-l-4 border-l-orange-500 bg-orange-50" data-testid="pending-approvals-alert">
            <CardContent className="p-6">
              <div className="flex items-center space-x-3">
                <div className="text-2xl">⚠️</div>
                <div>
                  <h3 className="font-semibold text-orange-800">
                    {pendingApprovals.length} User{pendingApprovals.length !== 1 ? 's' : ''} Awaiting Approval
                  </h3>
                  <p className="text-orange-700">
                    Please review and approve new registrations to grant access.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="approvals" className="space-y-6">
          <TabsList>
            <TabsTrigger value="approvals" data-testid="approvals-tab">
              User Approvals ({pendingApprovals.length})
            </TabsTrigger>
            <TabsTrigger value="children" data-testid="children-tab">
              Children Approvals ({pendingChildren.length})
            </TabsTrigger>
            <TabsTrigger value="all-users" data-testid="all-users-tab">
              All Users ({users.length})
            </TabsTrigger>
            <TabsTrigger value="settings" data-testid="settings-tab">
              Platform Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="approvals">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>📄</span>
                  <span>Pending User Approvals</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">
                    <div className="loading-spinner mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading users...</p>
                  </div>
                ) : pendingApprovals.length === 0 ? (
                  <div className="text-center py-8" data-testid="no-pending-approvals">
                    <div className="text-4xl mb-4">✅</div>
                    <p className="text-gray-600">No pending approvals at this time.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Name</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Role</TableHead>
                          <TableHead>Registration Date</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingApprovals.map(user => (
                          <TableRow key={user.id} data-testid={`pending-user-${user.id}`}>
                            <TableCell className="font-medium">
                              {user.first_name} {user.last_name}
                            </TableCell>
                            <TableCell>{user.email}</TableCell>
                            <TableCell>
                              <Badge className={
                                user.role === 'teacher' ? 'bg-green-100 text-green-700' :
                                user.role === 'parent' ? 'bg-purple-100 text-purple-700' :
                                'bg-blue-100 text-blue-700'
                              }>
                                {user.role === 'teacher' && '👩‍🏫'}
                                {user.role === 'parent' && '👨‍👩‍👧‍👦'}
                                {user.role === 'student' && '🎓'}
                                {' '}{user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              Just now
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-2">
                                <Button
                                  size="sm"
                                  onClick={() => approveUser(user.id)}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                  data-testid={`approve-user-${user.id}`}
                                >
                                  ✓ Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-red-200 text-red-600 hover:bg-red-50"
                                  onClick={() => rejectUser(user.id)}
                                  data-testid={`reject-user-${user.id}`}
                                >
                                  ✗ Reject
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="children">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>👶</span>
                  <span>Pending Children Approvals</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">
                    <div className="loading-spinner mx-auto"></div>
                    <p className="mt-2 text-gray-600">Loading children...</p>
                  </div>
                ) : pendingChildren.length === 0 ? (
                  <div className="text-center py-8" data-testid="no-pending-children">
                    <div className="text-4xl mb-4">👶</div>
                    <p className="text-gray-600">No pending children approvals at this time.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Child Name</TableHead>
                          <TableHead>Age</TableHead>
                          <TableHead>Grade</TableHead>
                          <TableHead>Diagnosis</TableHead>
                          <TableHead>Parent</TableHead>
                          <TableHead>Submitted</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingChildren.map(child => (
                          <TableRow key={child.id} data-testid={`pending-child-${child.id}`}>
                            <TableCell className="font-medium">
                              {child.name}
                            </TableCell>
                            <TableCell>{child.age} years</TableCell>
                            <TableCell>{child.grade}</TableCell>
                            <TableCell>
                              <Badge variant="secondary" className="text-xs">
                                {child.diagnosis}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div>
                                <div className="font-medium">{child.parent_name}</div>
                                <div className="text-sm text-gray-500">{child.parent_email}</div>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm text-gray-600">
                              {new Date(child.created_at).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-2">
                                <Button
                                  size="sm"
                                  onClick={() => approveChild(child.id)}
                                  className="bg-green-600 hover:bg-green-700 text-white"
                                  data-testid={`approve-child-${child.id}`}
                                >
                                  ✓ Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-red-200 text-red-600 hover:bg-red-50"
                                  onClick={() => rejectChild(child.id)}
                                  data-testid={`reject-child-${child.id}`}
                                >
                                  ✗ Reject
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="all-users">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <span>👥</span>
                  <span>All Users</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.map(user => (
                        <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                          <TableCell className="font-medium">
                            {user.first_name} {user.last_name}
                          </TableCell>
                          <TableCell>{user.email}</TableCell>
                          <TableCell>
                            <Badge className={
                              user.role === 'admin' ? 'bg-red-100 text-red-700' :
                              user.role === 'teacher' ? 'bg-green-100 text-green-700' :
                              user.role === 'parent' ? 'bg-purple-100 text-purple-700' :
                              'bg-blue-100 text-blue-700'
                            }>
                              {user.role === 'admin' && '🔴'}
                              {user.role === 'teacher' && '👩‍🏫'}
                              {user.role === 'parent' && '👨‍👩‍👧‍👦'}
                              {user.role === 'student' && '🎓'}
                              {' '}{user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={user.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}>
                              {user.is_approved ? '✓ Approved' : '⏳ Pending'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-blue-600 border-blue-200 hover:bg-blue-50"
                              onClick={() => viewUserDetails(user.id)}
                              data-testid={`view-user-${user.id}`}
                            >
                              View Details
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <span>⚙️</span>
                    <span>Platform Settings</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium">Auto-Approval for Teachers</h3>
                      <p className="text-sm text-gray-600">Automatically approve teacher registrations</p>
                    </div>
                    <Button size="sm" variant="outline" data-testid="toggle-auto-approval">
                      🔴 Disabled
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium">AI Tutor Status</h3>
                      <p className="text-sm text-gray-600">AI tutoring feature availability</p>
                    </div>
                    <Button size="sm" variant="outline" className="bg-green-50 text-green-700" data-testid="ai-tutor-status">
                      🟢 Active
                    </Button>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium">Email Notifications</h3>
                      <p className="text-sm text-gray-600">Send approval notifications via email</p>
                    </div>
                    <Button size="sm" variant="outline" data-testid="toggle-email-notifications">
                      🟡 **Mocked**
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <span>📈</span>
                    <span>System Analytics</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">📈</div>
                    <p className="text-gray-600">Analytics dashboard coming soon</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* User Details Modal */}
      <Dialog open={showDetailsModal} onOpenChange={setShowDetailsModal}>
        <DialogContent className="max-w-2xl" data-testid="user-details-modal">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
          </DialogHeader>
          {selectedUserDetails && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="font-semibold text-lg mb-3">Basic Information</h3>
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium">Name:</span> {selectedUserDetails.first_name} {selectedUserDetails.last_name}
                    </div>
                    <div>
                      <span className="font-medium">Email:</span> {selectedUserDetails.email}
                    </div>
                    <div>
                      <span className="font-medium">Role:</span> 
                      <Badge className={
                        selectedUserDetails.role === 'admin' ? 'bg-red-100 text-red-700 ml-2' :
                        selectedUserDetails.role === 'teacher' ? 'bg-green-100 text-green-700 ml-2' :
                        selectedUserDetails.role === 'parent' ? 'bg-purple-100 text-purple-700 ml-2' :
                        'bg-blue-100 text-blue-700 ml-2'
                      }>
                        {selectedUserDetails.role.charAt(0).toUpperCase() + selectedUserDetails.role.slice(1)}
                      </Badge>
                    </div>
                    <div>
                      <span className="font-medium">Status:</span>
                      <Badge className={`ml-2 ${selectedUserDetails.is_approved ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {selectedUserDetails.is_approved ? '✓ Approved' : '⏳ Pending'}
                      </Badge>
                    </div>
                    <div>
                      <span className="font-medium">Active:</span> {selectedUserDetails.is_active ? 'Yes' : 'No'}
                    </div>
                    <div>
                      <span className="font-medium">Registered:</span> {selectedUserDetails.created_at ? new Date(selectedUserDetails.created_at).toLocaleDateString() : 'N/A'}
                    </div>
                  </div>
                </div>
                
                <div>
                  <h3 className="font-semibold text-lg mb-3">Profile Information</h3>
                  <div className="space-y-2">
                    {selectedUserDetails.role === 'teacher' && (
                      <>
                        <div>
                          <span className="font-medium">Credentials:</span>
                          <p className="text-sm text-gray-600 mt-1">{selectedUserDetails.profile_data?.credentials || 'Not provided'}</p>
                        </div>
                        <div>
                          <span className="font-medium">Specialization:</span>
                          <p className="text-sm text-gray-600 mt-1">{selectedUserDetails.profile_data?.specialization || 'Not provided'}</p>
                        </div>
                      </>
                    )}
                    
                    {selectedUserDetails.role === 'parent' && (
                      <>
                        <div>
                          <span className="font-medium">Phone:</span>
                          <p className="text-sm text-gray-600 mt-1">{selectedUserDetails.profile_data?.phone || 'Not provided'}</p>
                        </div>
                        <div>
                          <span className="font-medium">Address:</span>
                          <p className="text-sm text-gray-600 mt-1">{selectedUserDetails.profile_data?.address || 'Not provided'}</p>
                        </div>
                      </>
                    )}
                    
                    {Object.keys(selectedUserDetails.profile_data || {}).length === 0 && (
                      <p className="text-sm text-gray-500 italic">No additional profile information available.</p>
                    )}
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 pt-4 border-t">
                {!selectedUserDetails.is_approved && (
                  <>
                    <Button
                      onClick={() => {
                        approveUser(selectedUserDetails.id);
                        setShowDetailsModal(false);
                      }}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      data-testid="approve-from-modal"
                    >
                      ✓ Approve User
                    </Button>
                    <Button
                      onClick={() => {
                        rejectUser(selectedUserDetails.id);
                        setShowDetailsModal(false);
                      }}
                      variant="outline"
                      className="border-red-200 text-red-600 hover:bg-red-50"
                      data-testid="reject-from-modal"
                    >
                      ✗ Reject User
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  onClick={() => setShowDetailsModal(false)}
                  data-testid="close-details-modal"
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminDashboard;