import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { LogIn, UserPlus } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AuthPage = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('login');

  // Login state
  const [loginData, setLoginData] = useState({ email: '', password: '' });

  // Register state
  const [registerData, setRegisterData] = useState({
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    full_name: '',
    birth_date: ''
  });

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/auth/login`, loginData);
      login(response.data.access_token, response.data.user);
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'خطا در ورود');
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (registerData.password !== registerData.confirmPassword) {
      toast.error('رمز عبور و تکرار آن یکسان نیستند');
      return;
    }

    if (!registerData.birth_date) {
      toast.error('تاریخ تولد الزامی است');
      return;
    }

    try {
      const { confirmPassword, ...dataToSend } = registerData;
      const response = await axios.post(`${API}/auth/register`, dataToSend);
      login(response.data.access_token, response.data.user);
      toast.success('ثبت‌نام با موفقیت انجام شد');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'خطا در ثبت‌نام');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-l from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            سیستم قرعه‌کشی
          </h1>
          <p className="text-gray-600">به سیستم قرعه‌کشی خوش آمدید</p>
        </div>

        <Card className="shadow-2xl border-0" data-testid="auth-card">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login" data-testid="login-tab">ورود</TabsTrigger>
              <TabsTrigger value="register" data-testid="register-tab">ثبت‌نام</TabsTrigger>
            </TabsList>

            {/* Login Tab */}
            <TabsContent value="login">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <LogIn className="w-5 h-5" />
                  ورود به حساب کاربری
                </CardTitle>
                <CardDescription>
                  برای ورود، ایمیل و رمز عبور خود را وارد کنید
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <Label htmlFor="login-email">ایمیل</Label>
                    <Input
                      id="login-email"
                      type="email"
                      placeholder="example@email.com"
                      value={loginData.email}
                      onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                      required
                      data-testid="login-email-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="login-password">رمز عبور</Label>
                    <Input
                      id="login-password"
                      type="password"
                      placeholder="********"
                      value={loginData.password}
                      onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                      required
                      data-testid="login-password-input"
                    />
                  </div>
                  <Button type="submit" className="w-full" size="lg" data-testid="login-submit-button">
                    ورود
                  </Button>
                </form>
              </CardContent>
            </TabsContent>

            {/* Register Tab */}
            <TabsContent value="register">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="w-5 h-5" />
                  ایجاد حساب کاربری جدید
                </CardTitle>
                <CardDescription>
                  برای ثبت‌نام، اطلاعات خود را وارد کنید (حداقل سن 18 سال)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div>
                    <Label htmlFor="register-name">نام و نام خانوادگی</Label>
                    <Input
                      id="register-name"
                      type="text"
                      placeholder="نام کامل خود را وارد کنید"
                      value={registerData.full_name}
                      onChange={(e) => setRegisterData({ ...registerData, full_name: e.target.value })}
                      required
                      data-testid="register-name-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="register-email">ایمیل</Label>
                    <Input
                      id="register-email"
                      type="email"
                      placeholder="example@email.com"
                      value={registerData.email}
                      onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                      required
                      data-testid="register-email-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="register-phone">شماره تلفن</Label>
                    <Input
                      id="register-phone"
                      type="tel"
                      placeholder="09123456789"
                      value={registerData.phone}
                      onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                      required
                      data-testid="register-phone-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="register-birthdate">تاریخ تولد</Label>
                    <Input
                      id="register-birthdate"
                      type="date"
                      value={registerData.birth_date}
                      onChange={(e) => setRegisterData({ ...registerData, birth_date: e.target.value })}
                      required
                      data-testid="register-birthdate-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="register-password">رمز عبور</Label>
                    <Input
                      id="register-password"
                      type="password"
                      placeholder="حداقل 8 کاراکتر"
                      value={registerData.password}
                      onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                      required
                      data-testid="register-password-input"
                    />
                  </div>
                  <div>
                    <Label htmlFor="register-confirm-password">تکرار رمز عبور</Label>
                    <Input
                      id="register-confirm-password"
                      type="password"
                      placeholder="رمز عبور را دوباره وارد کنید"
                      value={registerData.confirmPassword}
                      onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                      required
                      data-testid="register-confirm-password-input"
                    />
                  </div>
                  <Button type="submit" className="w-full" size="lg" data-testid="register-submit-button">
                    ثبت‌نام
                  </Button>
                </form>
              </CardContent>
            </TabsContent>
          </Tabs>
        </Card>

        <div className="text-center mt-6">
          <Button variant="link" onClick={() => navigate('/')} data-testid="back-home-button">
            بازگشت به صفحه اصلی
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;