import { supabase } from '@/lib/supabaseClient';
import { Session } from '@supabase/supabase-js';

interface PomodoroSessionData {
  user_id: string;
  subject_id: string;
  start_time: string;
  end_time?: string;
  duration?: number;
  completed?: boolean;
}

export const savePomodoroSession = async (sessionData: PomodoroSessionData) => {
  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .insert([sessionData])
    .select();

  if (error) {
    console.error('Error saving pomodoro session:', error);
    return null;
  }
  return data[0];
};

export const updatePomodoroSession = async (sessionId: string, updates: Partial<PomodoroSessionData>) => {
  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .update(updates)
    .eq('id', sessionId)
    .select();

  if (error) {
    console.error('Error updating pomodoro session:', error);
    return null;
  }
  return data[0];
};

export const getSubjectStudyTime = async (userId: string, subjectId: string): Promise<number> => {
  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .select('duration')
    .eq('user_id', userId)
    .eq('subject_id', subjectId);

  if (error) {
    console.error('Error fetching subject study time:', error);
    return 0;
  }

  const totalDuration = data.reduce((sum, session) => sum + (session.duration || 0), 0);
  return totalDuration;
};

export const getAllSubjectsStudyTime = async (userId: string): Promise<{ subject_id: string; total_duration: number }[]> => {
  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .select('subject_id, duration')
    .eq('user_id', userId);

  if (error) {
    console.error('Error fetching all subjects study time:', error);
    return [];
  }

  const studyTimeMap: { [key: string]: number } = {};
  data.forEach(session => {
    if (session.subject_id && session.duration !== null) {
      studyTimeMap[session.subject_id] = (studyTimeMap[session.subject_id] || 0) + session.duration;
    }
  });

  return Object.entries(studyTimeMap).map(([subject_id, total_duration]) => ({
    subject_id,
    total_duration
  }));
};

export const getAllSubjectsStudyTimeToday = async (userId: string): Promise<{ subject_id: string; total_duration: number }[]> => {
  // Calculate today's 4:00 AM in local time
  const now = new Date();
  const today4am = new Date(now);
  today4am.setHours(4, 0, 0, 0);
  if (now < today4am) {
    // If before 4am, use yesterday's 4am
    today4am.setDate(today4am.getDate() - 1);
  }
  const from = today4am.toISOString();
  const to = now.toISOString();

  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .select('subject_id, duration, start_time')
    .eq('user_id', userId)
    .gte('start_time', from)
    .lte('start_time', to);

  if (error) {
    console.error('Error fetching today\'s study time:', error);
    return [];
  }

  const studyTimeMap: { [key: string]: number } = {};
  data.forEach(session => {
    if (session.subject_id && session.duration !== null) {
      studyTimeMap[session.subject_id] = (studyTimeMap[session.subject_id] || 0) + session.duration;
    }
  });

  return Object.entries(studyTimeMap).map(([subject_id, total_duration]) => ({
    subject_id,
    total_duration
  }));
};

export const getDailyTotalStudyTimeForMonth = async (userId: string, year: number, month: number): Promise<{ date: string, total_seconds: number }[]> => {
  // month: 1-based (1=January)
  // Calculate the first and last day of the month, starting at 4:00 AM
  const firstDay = new Date(year, month - 1, 1, 4, 0, 0, 0);
  const lastDay = new Date(year, month, 1, 4, 0, 0, 0); // next month's 4am

  // Query all sessions in this range
  const { data, error } = await supabase
    .from('pomodoro_sessions')
    .select('start_time, duration')
    .eq('user_id', userId)
    .gte('start_time', firstDay.toISOString())
    .lt('start_time', lastDay.toISOString());

  if (error) {
    console.error('Error fetching monthly study time:', error);
    return [];
  }

  // Aggregate by day (4am-4am)
  const dayMap: { [date: string]: number } = {};
  data.forEach(session => {
    const start = new Date(session.start_time);
    // If before 4am, count as previous day
    let day = new Date(start);
    if (start.getHours() < 4) {
      day.setDate(day.getDate() - 1);
    }
    day.setHours(0, 0, 0, 0);
    const key = day.toISOString().slice(0, 10); // YYYY-MM-DD
    dayMap[key] = (dayMap[key] || 0) + (session.duration || 0);
  });

  return Object.entries(dayMap).map(([date, total_seconds]) => ({ date, total_seconds }));
};

// Update challenge progress for active challenges
export const updateChallengeProgress = async (userId: string) => {
  try {
    // Get all active challenges the user is participating in
    const { data: participations, error: participationsError } = await supabase
      .from('challenge_participants')
      .select('challenge_id, challenge:group_challenges(*)')
      .eq('user_id', userId);

    if (participationsError || !participations) return;

    // For each challenge, calculate user's total study time in the challenge period
    for (const participation of participations) {
      const challenge = participation.challenge as any;
      
      if (!challenge || !challenge.is_active) continue;

      // Get study time for this user during the challenge period
      const { data: sessions, error: sessionsError } = await supabase
        .from('pomodoro_sessions')
        .select('duration')
        .eq('user_id', userId)
        .gte('start_time', challenge.start_date)
        .lte('start_time', challenge.end_date);

      if (sessionsError || !sessions) continue;

      // Calculate total hours
      const totalSeconds = sessions.reduce((sum, session) => sum + (session.duration || 0), 0);
      const totalHours = totalSeconds / 3600;

      // Update progress
      await supabase
        .from('challenge_participants')
        .update({
          progress_hours: totalHours,
          completed: totalHours >= challenge.study_hours_goal
        })
        .eq('challenge_id', challenge.id)
        .eq('user_id', userId);
    }
  } catch (error) {
    console.error('Error updating challenge progress:', error);
  }
}; 