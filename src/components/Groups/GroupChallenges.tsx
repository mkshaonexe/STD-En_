import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus, Target, Calendar, Clock, Users, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { toast } from '@/components/ui/use-toast';
import { useIsMobile } from '@/hooks/use-mobile';
import { Progress } from '@/components/ui/progress';

interface GroupChallengesProps {
  groupId: string;
  userRole: string;
}

interface Challenge {
  id: string;
  name: string;
  description: string;
  study_hours_goal: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
  participant_count?: number;
  user_progress?: number;
  is_participating?: boolean;
}

const GroupChallenges: React.FC<GroupChallengesProps> = ({ groupId, userRole }) => {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [creating, setCreating] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    study_hours_goal: '',
    start_date: '',
    end_date: ''
  });

  const isAdminOrMod = ['admin', 'moderator', 'owner', 'creator'].includes(userRole);

  useEffect(() => {
    fetchChallenges();
    
    // Subscribe to real-time updates
    const subscription = supabase
      .channel('group_challenges')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'group_challenges',
        filter: `group_id=eq.${groupId}`
      }, fetchChallenges)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'challenge_participants'
      }, fetchChallenges)
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [groupId, user?.id]);

  const fetchChallenges = async () => {
    setLoading(true);
    try {
      // Fetch all challenges for the group
      const { data: challengesData, error: challengesError } = await supabase
        .from('group_challenges')
        .select('*')
        .eq('group_id', groupId)
        .order('created_at', { ascending: false });

      if (challengesError) throw challengesError;

      if (!challengesData) {
        setChallenges([]);
        setLoading(false);
        return;
      }

      // Fetch participant counts and user participation
      const challengesWithData = await Promise.all(
        challengesData.map(async (challenge) => {
          // Get participant count
          const { count } = await supabase
            .from('challenge_participants')
            .select('*', { count: 'exact', head: true })
            .eq('challenge_id', challenge.id);

          // Check if current user is participating
          const { data: participation } = await supabase
            .from('challenge_participants')
            .select('progress_hours')
            .eq('challenge_id', challenge.id)
            .eq('user_id', user?.id)
            .single();

          return {
            ...challenge,
            participant_count: count || 0,
            is_participating: !!participation,
            user_progress: participation?.progress_hours || 0
          };
        })
      );

      setChallenges(challengesWithData);
    } catch (error) {
      console.error('Error fetching challenges:', error);
      toast({
        title: 'Error',
        description: 'Failed to load challenges',
        variant: 'destructive'
      });
    }
    setLoading(false);
  };

  const handleCreateChallenge = async () => {
    if (!formData.name || !formData.study_hours_goal || !formData.start_date || !formData.end_date) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    setCreating(true);
    try {
      const { error } = await supabase
        .from('group_challenges')
        .insert([{
          group_id: groupId,
          created_by: user?.id,
          name: formData.name,
          description: formData.description,
          study_hours_goal: parseInt(formData.study_hours_goal),
          start_date: new Date(formData.start_date).toISOString(),
          end_date: new Date(formData.end_date).toISOString(),
          is_active: true
        }]);

      if (error) throw error;

      toast({
        title: 'Challenge Created',
        description: 'Your challenge has been created successfully!'
      });

      setShowCreateDialog(false);
      setFormData({
        name: '',
        description: '',
        study_hours_goal: '',
        start_date: '',
        end_date: ''
      });
      fetchChallenges();
    } catch (error: any) {
      console.error('Error creating challenge:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create challenge',
        variant: 'destructive'
      });
    }
    setCreating(false);
  };

  const handleJoinChallenge = async (challengeId: string) => {
    try {
      const { error } = await supabase
        .from('challenge_participants')
        .insert([{
          challenge_id: challengeId,
          user_id: user?.id,
          progress_hours: 0
        }]);

      if (error) {
        if (error.code === '23505') {
          toast({
            title: 'Already Joined',
            description: 'You are already participating in this challenge'
          });
        } else {
          throw error;
        }
      } else {
        toast({
          title: 'Joined Challenge',
          description: 'You have successfully joined the challenge!'
        });
        fetchChallenges();
      }
    } catch (error: any) {
      console.error('Error joining challenge:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to join challenge',
        variant: 'destructive'
      });
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysLeft = (endDate: string) => {
    const end = new Date(endDate);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  const getProgressPercentage = (progress: number, goal: number) => {
    return Math.min(Math.round((progress / goal) * 100), 100);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-6 bg-muted rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-muted rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Create Button */}
      {isAdminOrMod && (
        <div className="flex justify-between items-center">
          <h2 className={`font-semibold ${isMobile ? 'text-lg' : 'text-xl'}`}>
            Group Challenges
          </h2>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button size={isMobile ? 'sm' : 'default'}>
                <Plus className="h-4 w-4 mr-2" />
                Create Challenge
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Create New Challenge</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Challenge Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., 7-Day Study Sprint"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the challenge..."
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="study_hours_goal">Study Hours Goal *</Label>
                  <Input
                    id="study_hours_goal"
                    type="number"
                    placeholder="e.g., 20"
                    value={formData.study_hours_goal}
                    onChange={(e) => setFormData({ ...formData, study_hours_goal: e.target.value })}
                    min="1"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="start_date">Start Date *</Label>
                  <Input
                    id="start_date"
                    type="date"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="end_date">End Date *</Label>
                  <Input
                    id="end_date"
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateChallenge} disabled={creating}>
                  {creating ? 'Creating...' : 'Create Challenge'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Challenges List */}
      {challenges.length === 0 ? (
        <Card>
          <CardContent className="text-center p-8">
            <Target size={48} className="mx-auto mb-4 text-muted-foreground" />
            <h3 className="font-medium mb-2">No Challenges Yet</h3>
            <p className="text-muted-foreground text-sm">
              {isAdminOrMod 
                ? 'Create the first challenge to motivate your group members!'
                : 'Check back later for new challenges from your group admins.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {challenges.map((challenge) => {
            const daysLeft = getDaysLeft(challenge.end_date);
            const isActive = challenge.is_active && daysLeft > 0;
            const progressPercentage = challenge.is_participating 
              ? getProgressPercentage(challenge.user_progress || 0, challenge.study_hours_goal)
              : 0;

            return (
              <Card key={challenge.id} className={!isActive ? 'opacity-60' : ''}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <CardTitle className={isMobile ? 'text-base' : 'text-lg'}>
                          {challenge.name}
                        </CardTitle>
                        {isActive ? (
                          <Badge className="bg-green-500">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Ended</Badge>
                        )}
                      </div>
                      {challenge.description && (
                        <p className="text-sm text-muted-foreground">
                          {challenge.description}
                        </p>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Challenge Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center gap-2 text-sm">
                      <Target className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{challenge.study_hours_goal} hours</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <span>{challenge.participant_count} participants</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <span>{formatDate(challenge.end_date)}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{daysLeft} days left</span>
                    </div>
                  </div>

                  {/* User Progress */}
                  {challenge.is_participating && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Your Progress</span>
                        <span className="font-medium">
                          {challenge.user_progress?.toFixed(1)} / {challenge.study_hours_goal} hours
                        </span>
                      </div>
                      <Progress value={progressPercentage} className="h-2" />
                      <p className="text-xs text-muted-foreground text-right">
                        {progressPercentage}% Complete
                      </p>
                    </div>
                  )}

                  {/* Join Button */}
                  {!challenge.is_participating && isActive && (
                    <Button 
                      className="w-full" 
                      onClick={() => handleJoinChallenge(challenge.id)}
                    >
                      <TrendingUp className="h-4 w-4 mr-2" />
                      Join Challenge
                    </Button>
                  )}

                  {challenge.is_participating && isActive && (
                    <div className="text-center text-sm text-muted-foreground">
                      ✅ You're participating in this challenge
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default GroupChallenges;

