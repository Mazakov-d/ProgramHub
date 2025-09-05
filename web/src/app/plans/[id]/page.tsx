'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  Edit, 
  Save, 
  X, 
  Plus, 
  Trash2, 
  Heart, 
  CheckCircle, 
  Eye,
  GripVertical,
  FileText
} from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '@/config';
import { Program, Log, Plan } from '@/types';

export default function PlanPage() {
  const { user, token } = useAuth();
  const router = useRouter();
  const params = useParams();
  const planId = params.id as string;
  
  const [plan, setPlan] = useState<Plan | null>(null);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState({
    title: '',
    description: ''
  });
  const [globalNotes, setGlobalNotes] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [showMoveConfirm, setShowMoveConfirm] = useState<string | null>(null);

  useEffect(() => {
    if (user && token && planId) {
      fetchPlanData();
    }
  }, [user, router, planId]);

  const fetchPlanData = async () => {
    if (!user || !token || !planId) return;
    
    try {
      setLoading(true);
      const response = await axios.get(`${API_BASE_URL}/api/plans/${planId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPlan(response.data);
      setPrograms(response.data.programs || []);
      setGlobalNotes(response.data.description || '');
    } catch (error) {
      console.error('Failed to fetch plan:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePlan = async () => {
    if (!user || !token || !plan) return;
    
    try {
      await axios.put(`${API_BASE_URL}/api/plans/${planId}`, editData, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPlan(prev => prev ? { ...prev, ...editData } : null);
      setEditing(false);
    } catch (error) {
      console.error('Failed to update plan:', error);
    }
  };

  const handleSaveGlobalNotes = async () => {
    if (!user || !token || !plan) return;
    
    try {
      await axios.put(`${API_BASE_URL}/api/plans/${planId}`, {
        title: plan.title,
        description: globalNotes
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPlan(prev => prev ? { ...prev, description: globalNotes } : null);
    } catch (error) {
      console.error('Failed to update plan notes:', error);
    }
  };

  const handleDeleteProgram = async (programId: string) => {
    if (!user || !token) return;
    
    try {
      await axios.delete(`${API_BASE_URL}/api/programs/${programId}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPrograms(prev => prev.filter(p => p.id !== programId));
      setShowDeleteConfirm(null);
    } catch (error) {
      console.error('Failed to delete program:', error);
    }
  };

  const handleMoveProgram = async (programId: string) => {
    if (!user || !token) return;
    
    try {
      await axios.patch(`${API_BASE_URL}/api/programs/${programId}/move-to-plan`, {
        planId: null // Move to no plan
      }, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      setPrograms(prev => prev.filter(p => p.id !== programId));
      setShowMoveConfirm(null);
    } catch (error) {
      console.error('Failed to move program:', error);
    }
  };

  const handleCreateProgram = () => {
    router.push(`/programs/new?planId=${planId}`);
  };

  const getProgramStatus = (program: Program) => {
    if (!program.logs || !Array.isArray(program.logs)) return null;
    
    const completedLogs = program.logs.filter(log => log.completed);
    const totalLogs = program.logs.length;
    
    if (totalLogs === 0) return null;
    
    return {
      completed: completedLogs.length,
      total: totalLogs,
      percentage: Math.round((completedLogs.length / totalLogs) * 100)
    };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="mt-4 text-gray-600">Loading plan...</p>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Plan not found</h2>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === plan.ownerId;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.back()}
                className="p-2 rounded-lg hover:bg-gray-100"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              
              {editing ? (
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    value={editData.title}
                    onChange={(e) => setEditData({ ...editData, title: e.target.value })}
                    className="text-xl font-semibold bg-transparent border-b border-gray-300 focus:border-blue-500 focus:outline-none"
                    placeholder="Plan title..."
                  />
                  <button
                    onClick={handleSavePlan}
                    className="p-1 text-green-600 hover:bg-green-50 rounded"
                  >
                    <Save className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      setEditing(false);
                      setEditData({ title: plan.title, description: plan.description || '' });
                    }}
                    className="p-1 text-gray-400 hover:bg-gray-50 rounded"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <h1 className="text-xl font-semibold text-gray-900">{plan.title}</h1>
                  {isOwner && (
                    <button
                      onClick={() => {
                        setEditData({ title: plan.title, description: plan.description || '' });
                        setEditing(true);
                      }}
                      className="p-1 text-gray-400 hover:bg-gray-50 rounded"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
            
            {isOwner && (
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleCreateProgram}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Program</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Global Notes */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Plan Notes</h2>
              <textarea
                value={globalNotes}
                onChange={(e) => setGlobalNotes(e.target.value)}
                onBlur={handleSaveGlobalNotes}
                className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Add global notes for this plan..."
                disabled={!isOwner}
              />
              {isOwner && (
                <p className="text-sm text-gray-500 mt-2">
                  Notes are automatically saved when you click outside the text area.
                </p>
              )}
            </div>

            {/* Programs */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900">Programs</h2>
                <span className="text-sm text-gray-500">{programs.length} programs</span>
              </div>

              {programs.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No programs in this plan</h3>
                  <p className="text-gray-600 mb-4">Add programs to organize them in this plan</p>
                  {isOwner && (
                    <button
                      onClick={handleCreateProgram}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      Add Program
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {programs.map((program) => {
                    const status = getProgramStatus(program);
                    const isProgramOwner = user?.id === program.ownerId;
                    
                    return (
                      <div key={program.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <h3 className="text-lg font-semibold text-gray-900">{program.title}</h3>
                              {program.type !== 'general' && (
                                <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                                  {program.type}
                                </span>
                              )}
                            </div>
                            
                            {program.description && (
                              <p className="text-gray-600 mb-3 line-clamp-2">{program.description}</p>
                            )}
                            
                            <div className="flex items-center space-x-4 text-sm text-gray-500">
                              <div className="flex items-center space-x-1">
                                <Heart className="w-4 h-4" />
                                <span>{program.likes}</span>
                              </div>
                              {status && (
                                <div className="flex items-center space-x-1">
                                  <CheckCircle className="w-4 h-4" />
                                  <span>{status.completed}/{status.total} completed</span>
                                </div>
                              )}
                            </div>
                          </div>
                          
                          <div className="flex items-center space-x-2 ml-4">
                            <button
                              onClick={() => router.push(`/programs/${program.id}`)}
                              className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                              title="View Program"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            
                            {isOwner && (
                              <>
                                <button
                                  onClick={() => setShowMoveConfirm(program.id)}
                                  className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg"
                                  title={isProgramOwner ? 'Delete Program' : 'Remove from Plan'}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Plan Info */}
            <div className="bg-white rounded-lg p-6 shadow-sm border">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Plan Details</h3>
              <div className="space-y-3">
                <div>
                  <span className="text-sm font-medium text-gray-500">Created</span>
                  <p className="text-sm text-gray-900">{new Date(plan.createdAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-500">Last Updated</span>
                  <p className="text-sm text-gray-900">{new Date(plan.updatedAt).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="text-sm font-medium text-gray-500">Programs</span>
                  <p className="text-sm text-gray-900">{programs.length}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowDeleteConfirm(null)} />
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 relative z-10">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Delete Program</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete this program? This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteProgram(showDeleteConfirm)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Move Confirmation Modal */}
      {showMoveConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black bg-opacity-50" onClick={() => setShowMoveConfirm(null)} />
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4 relative z-10">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Remove Program</h3>
            <p className="text-gray-600 mb-6">
              Are you sure you want to remove this program from this plan?
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowMoveConfirm(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleMoveProgram(showMoveConfirm)}
                className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}