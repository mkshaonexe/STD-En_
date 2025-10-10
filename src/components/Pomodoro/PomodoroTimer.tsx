import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Play, Pause, RotateCcw, Settings } from 'lucide-react';
import { useTimerSettings } from '@/contexts/TimerContext';
import { useIsMobile } from '@/hooks/use-mobile';
import { timerThemes } from './TimerThemes';

interface PomodoroTimerProps {
  onStart?: () => void;
  onStop?: (durationInSeconds: number, completed: boolean) => void;
  onTimerComplete?: (durationInSeconds: number) => void;
  initialSeconds?: number;
  autoStart?: boolean;
  subjectName?: string;
  subjectId?: string;
  showCard?: boolean;
  onTimerUpdate?: (timeLeft: number, isRunning: boolean) => void;
  forceTheme?: string;
  theme?: string;
  circleSize?: number;
}

const PomodoroTimer = forwardRef<any, PomodoroTimerProps>(({
  onStart,
  onStop,
  onTimerComplete,
  initialSeconds = 25 * 60,
  autoStart = false,
  subjectName = 'Study',
  subjectId,
  showCard = true,
  onTimerUpdate,
  forceTheme,
  theme,
  circleSize
}, ref) => {
  const { timerSettings } = useTimerSettings();
  const isMobile = useIsMobile();
  const [timeLeft, setTimeLeft] = useState(initialSeconds);
  const [isRunning, setIsRunning] = useState(autoStart);
  const [isBreak, setIsBreak] = useState(false);
  const [pomodoroEnded, setPomodoroEnded] = useState(false);
  const [sessions, setSessions] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout>();
  const startTimeRef = useRef<number>(Date.now());
  const isFirstRender = useRef(true);
  const [elapsed, setElapsed] = useState(0);
  const lastStartRef = useRef<number | null>(null);

  useEffect(() => {
    setTimeLeft(initialSeconds);
    setElapsed(0);
    lastStartRef.current = null;
    if (autoStart) {
      startTimeRef.current = Date.now();
      lastStartRef.current = Date.now();
    }
  }, [initialSeconds, autoStart]);

  useEffect(() => {
    if (autoStart && isFirstRender.current) {
      onStart?.();
      isFirstRender.current = false;
    }
  }, [autoStart, onStart]);

  useEffect(() => {
    if (isRunning) {
      if (!intervalRef.current) {
        startTimeRef.current = Date.now() - (initialSeconds - timeLeft) * 1000;
        lastStartRef.current = Date.now();
      }
      intervalRef.current = setInterval(() => {
        setTimeLeft((prevTime) => {
          if (prevTime <= 0) {
            clearInterval(intervalRef.current);
            // Add last running segment
            if (lastStartRef.current) {
              setElapsed((prev) => prev + Math.floor((Date.now() - lastStartRef.current!) / 1000));
              lastStartRef.current = null;
            }
            const rawDuration = elapsed + (lastStartRef.current ? Math.floor((Date.now() - lastStartRef.current) / 1000) : 0);
            let duration;
            if (!isBreak) {
              // Timer ended naturally, use intended duration
              duration = initialSeconds;
              onTimerComplete?.(duration);
              setSessions((prevSessions) => prevSessions + 1);
              setIsRunning(false);
              setPomodoroEnded(true);
              // Do not start break
              return 0;
            } else {
              // For break logic (if ever used)
              duration = Math.max(0, Math.min(rawDuration, 21600));
              setIsBreak(false);
              setTimeLeft(timerSettings.defaultDuration);
              return timerSettings.defaultDuration;
            }
          }
          return prevTime - 1;
        });
      }, 1000);
    } else if (!isRunning && intervalRef.current) {
      clearInterval(intervalRef.current);
      // Add last running segment
      if (lastStartRef.current) {
        setElapsed((prev) => prev + Math.floor((Date.now() - lastStartRef.current!) / 1000));
        lastStartRef.current = null;
      }
    }
    return () => {
      clearInterval(intervalRef.current);
      // Add last running segment
      if (isRunning && lastStartRef.current) {
        setElapsed((prev) => prev + Math.floor((Date.now() - lastStartRef.current!) / 1000));
        lastStartRef.current = null;
      }
    };
  }, [isRunning, isBreak, timerSettings, onTimerComplete, initialSeconds, timeLeft]);

  useEffect(() => {
    onTimerUpdate?.(timeLeft, isRunning);
  }, [timeLeft, isRunning, onTimerUpdate]);

  useImperativeHandle(ref, () => ({
    getElapsedTime: () => {
      if (isRunning && lastStartRef.current) {
        return elapsed + Math.floor((Date.now() - lastStartRef.current) / 1000);
      }
      return elapsed;
    }
  }));

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStart = () => {
    setIsRunning(true);
    setPomodoroEnded(false);
    setElapsed(0);
    lastStartRef.current = Date.now();
    onStart?.();
  };

  const handlePause = () => {
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setPomodoroEnded(false);
    setElapsed(0);
    lastStartRef.current = null;
    setTimeLeft(isBreak ? timerSettings.breakDuration : timerSettings.defaultDuration);
  };

  let progress = 0;
  if (isRunning) {
    progress = isBreak
      ? 1 - (timeLeft / timerSettings.breakDuration)
      : 1 - (timeLeft / initialSeconds);
  }

  // Find the selected theme or default to classic circle
  const themeId = forceTheme || timerSettings.timerTheme;
  const selectedTheme = timerThemes.find(theme => theme.id === themeId) || timerThemes[0];
  const TimerComponent = selectedTheme.component;

  // Analog clock timer component
  const AnalogClockTimer = () => {
    const size = circleSize || (isMobile ? 280 : 320);
    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 40;
    
    // Calculate angle for the clock hand (starts at top, goes clockwise)
    const angle = (progress * 360) - 90; // -90 to start at top
    const radians = (angle * Math.PI) / 180;
    const handLength = radius - 10;
    const handX = centerX + handLength * Math.cos(radians);
    const handY = centerY + handLength * Math.sin(radians);
    
    // Generate tick marks and numbers
    const ticks = [];
    const numbers = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
    
    for (let i = 0; i < 60; i++) {
      const tickAngle = (i * 6 - 90) * (Math.PI / 180);
      const isMajor = i % 5 === 0;
      const tickStart = radius - (isMajor ? 12 : 6);
      const tickEnd = radius;
      
      const x1 = centerX + tickStart * Math.cos(tickAngle);
      const y1 = centerY + tickStart * Math.sin(tickAngle);
      const x2 = centerX + tickEnd * Math.cos(tickAngle);
      const y2 = centerY + tickEnd * Math.sin(tickAngle);
      
      ticks.push(
        <line
          key={`tick-${i}`}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="currentColor"
          strokeWidth={isMajor ? 2 : 1}
          className={isMajor ? 'text-foreground' : 'text-muted-foreground/30'}
          strokeLinecap="round"
        />
      );
    }
    
    // Add numbers
    const numberElements = numbers.map((num) => {
      const numAngle = ((num / 60) * 360 - 90) * (Math.PI / 180);
      const numRadius = radius - 28;
      const numX = centerX + numRadius * Math.cos(numAngle);
      const numY = centerY + numRadius * Math.sin(numAngle);
      
      return (
        <text
          key={`num-${num}`}
          x={numX}
          y={numY}
          textAnchor="middle"
          dominantBaseline="middle"
          className="text-foreground font-medium"
          fontSize={isMobile ? 14 : 16}
        >
          {num}
        </text>
      );
    });
    
    return (
      <div className="relative mx-auto" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform">
          {/* Background circle */}
          <circle
            cx={centerX}
            cy={centerY}
            r={radius + 5}
            fill="none"
            stroke="currentColor"
            strokeWidth="1"
            className="text-border/30"
          />
          
          {/* Tick marks */}
          {ticks}
          
          {/* Numbers */}
          {numberElements}
          
          {/* Center dot */}
          <circle
            cx={centerX}
            cy={centerY}
            r="8"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="2"
            className={isBreak ? "text-blue-500" : "text-orange-500"}
          />
          
          {/* Clock hand */}
          <line
            x1={centerX}
            y1={centerY}
            x2={handX}
            y2={handY}
            stroke="currentColor"
            strokeWidth="3"
            className={isBreak ? "text-blue-500" : "text-orange-500"}
            strokeLinecap="round"
          />
          
          {/* Hand tip circle */}
          <circle
            cx={handX}
            cy={handY}
            r="4"
            fill="currentColor"
            className={isBreak ? "text-blue-500" : "text-orange-500"}
          />
        </svg>
        
        {/* Time Display - Inside red box area (center-lower part of clock) */}
        <div 
          className="absolute left-1/2 transform -translate-x-1/2"
          style={{ top: isMobile ? '55%' : '55%' }}
        >
          <div
            className={`font-mono font-bold text-center ${
              isMobile ? 'text-4xl' : 'text-5xl'
            }`}
          >
            {formatTime(timeLeft)}
          </div>
        </div>
        
        {/* Subject Name - In green box area (below clock) */}
        <div 
          className="absolute left-1/2 transform -translate-x-1/2"
          style={{ bottom: isMobile ? '-35px' : '-40px' }}
        >
          <div
            className={`text-center whitespace-nowrap font-semibold ${
              isMobile ? 'text-base' : 'text-xl'
            }`}
          >
            {isBreak ? 'Break Time' : subjectName}
          </div>
        </div>
      </div>
    );
  };

  const timerContent = (
    <div className={`text-center ${showCard ? (isMobile ? 'p-2' : 'p-8') : ''}`}>
      {/* Timer Display */}
      <div className={`relative ${isMobile ? 'mb-12' : 'mb-16'}`}>
        {selectedTheme.id === 'default' ? (
          // Analog Clock Timer
          <AnalogClockTimer />
        ) : (
          // Themed timer
          <div className="flex flex-col items-center">
            <TimerComponent timeLeft={timeLeft} isRunning={isRunning} theme={theme} />
            <div className={`text-muted-foreground mt-2 ${
              isMobile ? 'text-xs' : 'text-base'
            }`}>
              {isBreak ? 'Break Time' : subjectName}
            </div>
          </div>
        )}
      </div>

      {/* Pomodoro Ended Message */}
      {pomodoroEnded && (
        <div className="mb-4 text-lg font-bold text-green-600">Pomodoro Ended</div>
      )}

      {/* Session Counter */}
      {/* Removed Sessions completed UI */}

      {/* Control Buttons */}
      {/* Removed Pause/Reset buttons UI */}
    </div>
  );

  if (!showCard) {
    return timerContent;
  }

  return (
    <Card className={`w-full mx-auto ${isMobile ? 'max-w-xs' : 'max-w-md'}`}>
      <CardContent>
        {timerContent}
      </CardContent>
    </Card>
  );
});

export default PomodoroTimer;
