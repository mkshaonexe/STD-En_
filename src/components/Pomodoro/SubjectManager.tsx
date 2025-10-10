import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Trash2, Edit3, Plus, Play } from 'lucide-react';
import { useSubjects } from '@/contexts/SubjectsContext';
import SubjectPieChart from '../Dashboard/SubjectPieChart';
import { getAllSubjectsStudyTimeToday } from '@/lib/pomodoroService';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';

const SubjectManager: React.FC = () => {
  const navigate = useNavigate();
  const { subjects, addSubject, updateSubject, deleteSubject, fetchSubjects } = useSubjects();
  const { user } = useAuth();
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [newSubject, setNewSubject] = useState('');
  const [newSubjectColor, setNewSubjectColor] = useState('#3b82f6'); // Default blue color
  const [editingSubject, setEditingSubject] = useState<any | null>(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('');
  const [subjectsStudyTime, setSubjectsStudyTime] = useState<{ [key: string]: number }>({});
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const colors = ['#3b82f6', '#ef4444', '#06b6d4', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#84cc16'];

  useEffect(() => {
    const loadStudyTimes = async () => {
      if (user?.id) {
        const times = await getAllSubjectsStudyTimeToday(user.id);
        const map: { [key: string]: number } = {};
        times.forEach(item => {
          map[item.subject_id] = item.total_duration;
        });
        setSubjectsStudyTime(map);
      }
    };
    loadStudyTimes();

    // Set up a refresh interval if you want real-time updates without manual refresh
    const interval = setInterval(loadStudyTimes, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, [user?.id]);

  const handleAddSubject = async () => {
    if (newSubject.trim()) {
      const newSubjectObj = {
        name: newSubject.trim(),
        color: newSubjectColor
      };
      await addSubject(newSubjectObj);
      setNewSubject('');
      setNewSubjectColor('#3b82f6'); // Reset to default color
      setIsAddDialogOpen(false);
      
      toast({
        title: "Subject Added",
        description: `"${newSubjectObj.name}" has been added successfully.`,
      });
      
      // Refresh study times after adding a new subject
      if (user?.id) {
        const times = await getAllSubjectsStudyTimeToday(user.id);
        const map: { [key: string]: number } = {};
        times.forEach(item => {
          map[item.subject_id] = item.total_duration;
        });
        setSubjectsStudyTime(map);
      }
    }
  };

  const handleOpenAddDialog = () => {
    setIsAddDialogOpen(true);
  };

  const handleCancelAdd = () => {
    setNewSubject('');
    setNewSubjectColor('#3b82f6');
    setIsAddDialogOpen(false);
  };

  // Refreshes study times after a subject is deleted
  const handleDeleteSubject = (id: string) => {
    const subjectToDelete = subjects.find(s => s.id === id);
    deleteSubject(id);
    
    if (subjectToDelete) {
      toast({
        title: "Subject Deleted",
        description: `"${subjectToDelete.name}" has been deleted.`,
      });
    }
    
    // Refresh study times after deleting a subject
    if (user?.id) {
      getAllSubjectsStudyTimeToday(user.id).then(times => {
        const map: { [key: string]: number } = {};
        times.forEach(item => {
          map[item.subject_id] = item.total_duration;
        });
        setSubjectsStudyTime(map);
      });
    }
  };

  const handleStartSession = (subjectId: string, subjectName: string) => {
    navigate(`/pomodoro?subject=${encodeURIComponent(subjectName)}&subjectId=${encodeURIComponent(subjectId)}&autoStart=true`);
  };

  const handleEditSubject = (subject: any) => {
    setEditingSubject(subject);
    setEditName(subject.name);
    setEditColor(subject.color);
    setIsEditDialogOpen(true);
  };

  const handleSaveEdit = () => {
    if (editingSubject && editName.trim()) {
      updateSubject(editingSubject.id, {
        name: editName.trim(),
        color: editColor
      });
      setEditingSubject(null);
      setEditName('');
      setEditColor('');
      setIsEditDialogOpen(false);
      
      toast({
        title: "Subject Updated",
        description: `"${editName.trim()}" has been updated successfully.`,
      });
      
      // Refresh study times after editing a subject (name might not affect time, but good to be consistent)
      if (user?.id) {
        getAllSubjectsStudyTimeToday(user.id).then(times => {
          const map: { [key: string]: number } = {};
          times.forEach(item => {
            map[item.subject_id] = item.total_duration;
          });
          setSubjectsStudyTime(map);
        });
      }
    }
  };

  const handleCancelEdit = () => {
    setEditingSubject(null);
    setEditName('');
    setEditColor('');
    setIsEditDialogOpen(false);
  };

  function formatSecondsToHHMMSS(totalSeconds: number) {
    const h = Math.floor(totalSeconds / 3600).toString().padStart(2, '0');
    const m = Math.floor((totalSeconds % 3600) / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  }

  // Add total study time calculation
  const totalSeconds = Object.values(subjectsStudyTime).reduce((sum, sec) => sum + (sec || 0), 0);

  return (
    <div className={isMobile ? 'space-y-4' : 'space-y-6'}>
      <Card className={isMobile ? 'shadow-md' : ''}>
        <CardHeader className={isMobile ? 'p-4 pb-3' : ''}>
          <CardTitle className={`text-center ${isMobile ? 'text-lg font-semibold' : ''}`}>Subject</CardTitle>
        </CardHeader>
        <CardContent className={isMobile ? 'space-y-2 p-4 pt-0' : 'space-y-4'}>
          {/* Subject List */}
          <div className={isMobile ? 'space-y-2' : 'space-y-2'}>
            {subjects.map(subject => (
              <div 
                key={subject.id} 
                className={`flex items-center justify-between rounded-lg transition-all ${
                  isMobile 
                    ? 'p-2.5 bg-muted/40 border border-border/50 shadow-sm hover:shadow-md' 
                    : 'p-3 bg-muted/30'
                }`}
              >
                <div className={`flex items-center ${isMobile ? 'gap-2.5' : 'gap-3'}`}>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={`rounded-full p-0 flex items-center justify-center transition-transform active:scale-95 hover:scale-105 shadow-sm ${
                      isMobile ? 'w-8 h-8' : 'w-8 h-8'
                    }`}
                    onClick={() => handleStartSession(subject.id, subject.name)}
                    style={{ backgroundColor: subject.color }}
                  >
                    <Play size={isMobile ? 14 : 16} className="text-white ml-0.5" />
                  </Button>
                  <span className={`font-semibold ${isMobile ? 'text-sm' : 'text-base'}`}>{subject.name}</span>
                </div>
                <div className={`flex items-center ${isMobile ? 'gap-0.5' : 'gap-2'}`}>
                  <span className={`text-muted-foreground font-mono font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>
                    {formatSecondsToHHMMSS(subjectsStudyTime[subject.id] || 0)}
                  </span>
                  <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className={`transition-colors hover:bg-muted ${isMobile ? 'h-8 w-8 p-0' : ''}`} 
                        onClick={() => handleEditSubject(subject)}
                      >
                        <Edit3 size={isMobile ? 14 : 16} />
                      </Button>
                    </DialogTrigger>
                    <DialogContent className={`${isMobile ? 'w-[95vw] max-w-[380px] rounded-xl' : 'sm:max-w-md'}`}>
                      <DialogHeader>
                        <DialogTitle className={isMobile ? 'text-lg' : ''}>Edit Subject</DialogTitle>
                      </DialogHeader>
                      <div className={isMobile ? 'space-y-3' : 'space-y-4'}>
                        <div>
                          <label className={`font-medium mb-2 block ${isMobile ? 'text-xs' : 'text-sm'}`}>Subject Name</label>
                          <Input 
                            value={editName} 
                            onChange={e => setEditName(e.target.value)} 
                            placeholder="Enter subject name"
                            className={isMobile ? 'h-10' : ''}
                          />
                        </div>
                        <div>
                          <label className={`font-medium mb-2 block ${isMobile ? 'text-xs' : 'text-sm'}`}>Color</label>
                          <div className={`flex gap-2 flex-wrap ${isMobile ? 'justify-center' : ''}`}>
                            {colors.map(color => (
                              <button 
                                key={color} 
                                className={`rounded-full border-2 transition-all shadow-sm active:scale-95 ${
                                  editColor === color 
                                    ? 'border-foreground scale-110 ring-2 ring-offset-2 ring-offset-background ring-foreground/20' 
                                    : 'border-border hover:border-foreground/50'
                                } ${isMobile ? 'w-10 h-10' : 'w-8 h-8'}`} 
                                style={{ backgroundColor: color }} 
                                onClick={() => setEditColor(color)} 
                              />
                            ))}
                          </div>
                        </div>
                        <div className={`flex gap-2 ${isMobile ? 'pt-2' : ''} justify-end`}>
                          <Button 
                            variant="outline" 
                            onClick={handleCancelEdit}
                            className={isMobile ? 'h-10 px-4' : ''}
                          >
                            Cancel
                          </Button>
                          <Button 
                            onClick={handleSaveEdit}
                            className={isMobile ? 'h-10 px-4' : ''}
                          >
                            Save
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`transition-colors hover:bg-red-50 dark:hover:bg-red-950/20 ${isMobile ? 'h-8 w-8 p-0' : ''}`} 
                    onClick={() => handleDeleteSubject(subject.id)}
                  >
                    <Trash2 size={isMobile ? 14 : 16} className="text-red-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Add New Subject */}
          <div className="flex gap-2 mt-3">
            <div className="flex-1 relative">
              <Input 
                placeholder="Type or select subject..." 
                value={''} // Always empty, just a trigger
                className={`pr-12 transition-all ${
                  isMobile 
                    ? 'h-10 text-sm border-dashed hover:border-solid hover:border-green-500' 
                    : ''
                }`}
                readOnly // Prevent typing in the input
                onClick={handleOpenAddDialog}
                style={{ cursor: 'pointer' }}
              />
              <div className="absolute right-2 top-1/2 transform -translate-y-1/2 flex gap-1">
                {/* Remove the color box and add the + button */}
                <Button 
                  size="sm" 
                  className={`rounded-full p-0 bg-green-500 hover:bg-green-600 transition-transform active:scale-95 hover:scale-105 shadow-sm ${
                    isMobile ? 'w-7 h-7' : 'w-6 h-6'
                  }`} 
                  onClick={handleOpenAddDialog}
                >
                  <Plus size={isMobile ? 14 : 12} />
                </Button>
              </div>
            </div>
          </div>

          {/* Add Subject Dialog */}
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogContent className={`${isMobile ? 'w-[95vw] max-w-[380px] rounded-xl' : 'sm:max-w-md'}`}>
              <DialogHeader>
                <DialogTitle className={isMobile ? 'text-lg' : ''}>Add New Subject</DialogTitle>
              </DialogHeader>
              <div className={isMobile ? 'space-y-3' : 'space-y-4'}>
                <div>
                  <label className={`font-medium mb-2 block ${isMobile ? 'text-xs' : 'text-sm'}`}>Subject Name</label>
                  <Input 
                    value={newSubject} 
                    onChange={e => setNewSubject(e.target.value)} 
                    placeholder="Enter subject name" 
                    autoFocus
                    className={isMobile ? 'h-10' : ''}
                  />
                </div>
                <div>
                  <label className={`font-medium mb-2 block ${isMobile ? 'text-xs' : 'text-sm'}`}>Color</label>
                  <div className={`flex gap-2 flex-wrap ${isMobile ? 'justify-center' : ''}`}>
                    {colors.map(color => (
                      <button 
                        key={color} 
                        className={`rounded-full border-2 transition-all shadow-sm active:scale-95 ${
                          newSubjectColor === color 
                            ? 'border-foreground scale-110 ring-2 ring-offset-2 ring-offset-background ring-foreground/20' 
                            : 'border-border hover:border-foreground/50'
                        } ${isMobile ? 'w-10 h-10' : 'w-8 h-8'}`} 
                        style={{ backgroundColor: color }}
                        onClick={() => setNewSubjectColor(color)} 
                      />
                    ))}
                  </div>
                </div>
                <div className={`flex gap-2 ${isMobile ? 'pt-2' : ''} justify-end`}>
                  <Button 
                    variant="outline" 
                    onClick={handleCancelAdd}
                    className={isMobile ? 'h-10 px-4' : ''}
                  >
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleAddSubject} 
                    disabled={!newSubject.trim()}
                    className={isMobile ? 'h-10 px-4' : ''}
                  >
                    Add Subject
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </CardContent>
      </Card>

      {/* Pie Chart - Mobile optimized with better spacing */}
      <Card className={isMobile ? 'shadow-md' : ''}>
        <CardHeader className={isMobile ? 'p-4 pb-3' : ''}>
          <CardTitle className={`text-center ${isMobile ? 'text-lg font-semibold' : ''}`}>Study Time by Subject</CardTitle>
        </CardHeader>
        <CardContent className={isMobile ? 'p-4 pt-2' : ''}>
          <div className={isMobile ? 'max-w-[280px] mx-auto' : ''}>
            <SubjectPieChart data={subjects.map(s => ({ ...s, minutes: (subjectsStudyTime[s.id] || 0) / 60 }))} />
          </div>
          <div className={`flex flex-wrap justify-center ${isMobile ? 'gap-x-3 gap-y-2 mt-4' : 'gap-4 mt-4'}`}>
            {subjects.map(subject => (
              <div key={subject.id} className="flex items-center gap-1.5">
                <div className={`rounded-full ${isMobile ? 'w-3 h-3' : 'w-3 h-3'}`} style={{
                  backgroundColor: subject.color
                }} />
                <span className={`font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>{subject.name}</span>
              </div>
            ))}
          </div>
          <div className={`flex justify-center ${isMobile ? 'mt-4' : 'mt-4'}`}>
            <Button 
              variant="outline" 
              size="sm" 
              disabled 
              className={isMobile ? 'text-xs h-9 px-4 font-medium' : ''}
            >
              Total: {formatSecondsToHHMMSS(totalSeconds)}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SubjectManager;
