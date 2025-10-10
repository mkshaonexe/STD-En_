import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import PomodoroTimer from '@/components/Pomodoro/PomodoroTimer';
import SubjectManager from '@/components/Pomodoro/SubjectManager';
import StudyingCounter from '@/components/Home/StudyingCounter';
import { useAuth } from '@/contexts/AuthContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { Clock, BookOpen, Target } from 'lucide-react';

const Home = () => {
  const { user } = useAuth();
  const isMobile = useIsMobile();

  const todayStats = {
    totalMinutes: 145,
    sessions: 6,
    subjects: [
      { name: 'Mathematics', minutes: 50 },
      { name: 'Physics', minutes: 45 },
      { name: 'Computer Science', minutes: 50 }
    ]
  };

  const handleSessionStart = () => {
    console.log('Session started');
  };

  const handleSessionStop = () => {
    console.log('Session stopped');
  };

  return (
    <div className={`space-y-3 ${isMobile ? '' : 'space-y-6'}`}>
      {/* Live Studying Counter */}
      <div className={isMobile ? '' : 'max-w-md mx-auto'}>
        <StudyingCounter />
      </div>

      {/* Greeting Header */}
      <div className={`text-center ${isMobile ? '' : 'px-2 sm:px-4'}`}>
        <h1 className={`font-bold text-foreground mb-1 ${
          isMobile ? 'text-xl' : 'text-3xl lg:text-4xl'
        }`}>
          Hello, {user?.name?.split(' ')[0]}! 👋
        </h1>
        <p className={`text-muted-foreground ${
          isMobile ? 'text-sm' : 'text-lg lg:text-xl'
        }`}>
          {new Date().toLocaleDateString('en-US', { 
            weekday: 'short', 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
          })}
        </p>
      </div>

      {/* Subject Management */}
      <div className={isMobile ? '' : 'max-w-md mx-auto'}>
        <SubjectManager />
      </div>

      {/* Pomodoro Timer - with card */}
      <div className={isMobile ? '' : ''}>
        <PomodoroTimer 
          onStart={handleSessionStart} 
          onStop={handleSessionStop}
          showCard={true}
        />
      </div>

      {/* Today's Summary */}
      <div className={`grid w-full ${isMobile ? 'grid-cols-3 gap-2' : 'grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6 max-w-4xl mx-auto'}`} style={{ minWidth: 0 }}>
        <Card className="animate-fade-in bg-card shadow-lg w-full min-w-0">
          <CardContent className={`text-center ${isMobile ? 'p-3 py-2' : 'p-6'}`}>
            <Clock className={`mx-auto text-primary ${isMobile ? 'h-4 w-4 mb-1' : 'h-8 w-8 mb-2'}`} />
            <div className={`font-bold text-foreground ${isMobile ? 'text-xs' : 'text-2xl'}`}>
              {Math.floor(todayStats.totalMinutes / 60)}h {todayStats.totalMinutes % 60}m
            </div>
            <p className={`text-muted-foreground ${isMobile ? 'text-[10px] leading-tight' : 'text-sm'}`}>
              {isMobile ? 'Time' : 'Total Study Time'}
            </p>
          </CardContent>
        </Card>

        <Card className="animate-fade-in bg-card shadow-lg w-full min-w-0" style={{ animationDelay: '0.1s' }}>
          <CardContent className={`text-center ${isMobile ? 'p-3 py-2' : 'p-6'}`}>
            <Target className={`mx-auto text-primary ${isMobile ? 'h-4 w-4 mb-1' : 'h-8 w-8 mb-2'}`} />
            <div className={`font-bold text-foreground ${isMobile ? 'text-xs' : 'text-2xl'}`}>
              {todayStats.sessions}
            </div>
            <p className={`text-muted-foreground ${isMobile ? 'text-[10px] leading-tight' : 'text-sm'}`}>
              {isMobile ? 'Sessions' : 'Study Sessions'}
            </p>
          </CardContent>
        </Card>

        <Card className="animate-fade-in bg-card shadow-lg w-full min-w-0" style={{ animationDelay: '0.2s' }}>
          <CardContent className={`text-center ${isMobile ? 'p-3 py-2' : 'p-6'}`}>
            <BookOpen className={`mx-auto text-primary ${isMobile ? 'h-4 w-4 mb-1' : 'h-8 w-8 mb-2'}`} />
            <div className={`font-bold text-foreground ${isMobile ? 'text-xs' : 'text-2xl'}`}>
              {todayStats.subjects.length}
            </div>
            <p className={`text-muted-foreground ${isMobile ? 'text-[10px] leading-tight' : 'text-sm'}`}>
              {isMobile ? 'Subjects' : 'Subjects Studied'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Subject Breakdown */}
      {!isMobile && (
        <Card className="animate-fade-in bg-card shadow-lg w-full min-w-0 mt-2" style={{ animationDelay: '0.3s' }}>
          <CardHeader className="p-3 pb-1">
            <CardTitle className="text-base sm:text-lg">Today's Subject Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="p-3 pt-1">
            <div className="space-y-1 w-full">
              {todayStats.subjects.map((subject, index) => (
                <div key={index} className="flex flex-wrap justify-between items-center min-w-0 w-full">
                  <span className="text-foreground text-xs sm:text-sm truncate max-w-[60%]">{subject.name}</span>
                  <span className="text-muted-foreground text-xs sm:text-sm">{subject.minutes} min</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Home;
