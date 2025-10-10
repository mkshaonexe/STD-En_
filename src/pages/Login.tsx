import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { supabase } from '@/lib/supabaseClient';
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/contexts/ThemeContext';
import { AlertCircle, Mail, X } from 'lucide-react';

export default function Login() {
  const [errorMessage, setErrorMessage] = useState('');
  const form = useForm();
  const navigate = useNavigate();
  const { theme } = useTheme();

  const onSubmit = async (data: any) => {
    setErrorMessage(''); // Clear previous errors
    const { email, password } = data;
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (!error) {
      navigate('/');
    } else {
      setErrorMessage(error.message);
    }
  };

  // Match /welcome page background
  const THEME_BG = {
    dark: '#18181b',
    modern: '#f3f4f6',
    green: '#e9f5ef',
    blue: '#eaf1fb',
    orange: '#fff7ed',
    ash: '#23272f',
  };
  const backgroundColor = THEME_BG[theme] || THEME_BG['modern'];

  return (
    <div className="flex justify-center items-center min-h-screen" style={{ background: backgroundColor }}>
      <div className="w-full max-w-md p-8 rounded-xl shadow-xl border border-white/20 bg-white/10 backdrop-blur-md" style={{ boxShadow: '0 8px 32px 0 rgba(31, 38, 135, 0.18)' }}>
        <h2 className="text-2xl font-bold mb-6 text-center">Login</h2>
        
        {/* Modern Error Alert */}
        {errorMessage && (
          <Alert variant="destructive" className="mb-6 border-red-500/50 bg-red-500/10 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              {errorMessage.toLowerCase().includes('email not confirmed') ? (
                <Mail className="h-5 w-5 text-red-500 mt-0.5" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-500 mt-0.5" />
              )}
              <div className="flex-1">
                <AlertDescription className="text-red-700 dark:text-red-300">
                  {errorMessage.toLowerCase().includes('email not confirmed') ? (
                    <>
                      <strong className="font-semibold block mb-1">Email Not Confirmed</strong>
                      <span className="text-sm">
                        Please check your email inbox and click the confirmation link to verify your account before logging in.
                      </span>
                    </>
                  ) : (
                    <span className="font-medium">{errorMessage}</span>
                  )}
                </AlertDescription>
              </div>
              <button
                onClick={() => setErrorMessage('')}
                className="text-red-500 hover:text-red-700 transition-colors"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </Alert>
        )}

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField name="email" control={form.control} rules={{ required: 'Email is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input type="email" placeholder="Email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField name="password" control={form.control} rules={{ required: 'Password is required' }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input type="password" placeholder="Password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full">Login</Button>
          </form>
        </Form>
        <Button variant="outline" className="w-full mt-4" onClick={() => navigate('/register')}>
          Register
        </Button>
      </div>
    </div>
  );
} 