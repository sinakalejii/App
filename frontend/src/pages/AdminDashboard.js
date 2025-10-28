import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Settings, Users, Trophy, DollarSign } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = () => {
  const { logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [statistics, setStatistics] = useState({});
  const [users, setUsers] = useState([]);
  const [lotteries, setLotteries] = useState([]);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    fetchStatistics();
    fetchUsers();
    fetchLotteries();
    fetchSettings();
  }, []);

  const fetchStatistics = async () => {
    try {
      const response = await axios.get(`${API}/admin/statistics`);
      setStatistics(response.data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await axios.get(`${API}/admin/users`);
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchLotteries = async () => {
    try {
      const response = await axios.get(`${API}/admin/lotteries`);
      setLotteries(response.data.lotteries || []);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/admin/settings`);
      setSettings(response.data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleUpdateSettings = async (e) => {
    e.preventDefault();
    try {
      await axios.put(`${API}/admin/settings`, settings);
      toast.success('تنظیمات با موفقیت به‌روزرسانی شد');
    } catch (error) {
      toast.error('خطا در به‌روزرسانی تنظیمات');
    }
  };

  const handleApproveLottery = async (lotteryId, approved) => {
    try {
      await axios.put(`${API}/admin/lotteries/${lotteryId}/approve?approved=${approved}`);
      toast.success(approved ? 'قرعه‌کشی تایید شد' : 'قرعه‌کشی رد شد');
      fetchLotteries();
    } catch (error) {
      toast.error('خطا در عملیات');
    }
  };

  const handleChangeUserRole = async (userId, newRole) => {
    try {
      await axios.put(`${API}/admin/users/${userId}/role?role=${newRole}`);
      toast.success('نقش کاربر تغییر کرد');
      fetchUsers();
    } catch (error) {
      toast.error('خطا در تغییر نقش');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50" dir="rtl">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">پنل مدیریت</h1>
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => navigate('/')}>صفحه اصلی</Button>
            <Button variant="outline" onClick={logout}>خروج</Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                کاربران
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{statistics.total_users || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Trophy className="w-5 h-5" />
                قرعه‌کشی‌ها
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{statistics.total_lotteries || 0}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                درآمد کل
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{new Intl.NumberFormat('fa-IR').format(statistics.total_revenue || 0)} تومان</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <DollarSign className="w-5 h-5" />
                کمیسیون
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{new Intl.NumberFormat('fa-IR').format(statistics.total_commission || 0)} تومان</div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="lotteries" className="space-y-6">
          <TabsList>
            <TabsTrigger value="lotteries">قرعه‌کشی‌ها</TabsTrigger>
            <TabsTrigger value="users">کاربران</TabsTrigger>
            <TabsTrigger value="settings">تنظیمات</TabsTrigger>
          </TabsList>

          <TabsContent value="lotteries">
            <Card>
              <CardHeader>
                <CardTitle>مدیریت قرعه‌کشی‌ها</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {lotteries.map((lottery) => (
                    <div key={lottery.id} className="p-4 border rounded-lg flex justify-between items-center">
                      <div>
                        <div className="font-semibold">{lottery.title}</div>
                        <div className="text-sm text-gray-600">وضعیت: {lottery.status}</div>
                      </div>
                      <div className="flex gap-2">
                        {!lottery.approved && (
                          <>
                            <Button size="sm" onClick={() => handleApproveLottery(lottery.id, true)}>تایید</Button>
                            <Button size="sm" variant="destructive" onClick={() => handleApproveLottery(lottery.id, false)}>رد</Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>مدیریت کاربران</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {users.map((user) => (
                    <div key={user.id} className="p-4 border rounded-lg flex justify-between items-center">
                      <div>
                        <div className="font-semibold">{user.full_name}</div>
                        <div className="text-sm text-gray-600">{user.email}</div>
                      </div>
                      <div>
                        <select
                          value={user.role}
                          onChange={(e) => handleChangeUserRole(user.id, e.target.value)}
                          className="border rounded px-2 py-1"
                        >
                          <option value="user">کاربر عادی</option>
                          <option value="organizer">برگزارکننده</option>
                          <option value="support">پشتیبان</option>
                          <option value="admin">مدیر</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="settings">
            <Card>
              <CardHeader>
                <CardTitle>تنظیمات سایت</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateSettings} className="space-y-4">
                  <div>
                    <Label>هزینه اشتراک (تومان)</Label>
                    <Input
                      type="number"
                      value={settings.subscription_fee || ''}
                      onChange={(e) => setSettings({...settings, subscription_fee: parseFloat(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label>درصد کمیسیون پیش‌فرض (%)</Label>
                    <Input
                      type="number"
                      value={settings.commission_default || ''}
                      onChange={(e) => setSettings({...settings, commission_default: parseFloat(e.target.value)})}
                    />
                  </div>
                  <div>
                    <Label>کلید API زرین‌پال</Label>
                    <Input
                      value={settings.zarinpal_merchant_id || ''}
                      onChange={(e) => setSettings({...settings, zarinpal_merchant_id: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label>کلید API کاوه‌نگار</Label>
                    <Input
                      value={settings.kavenegar_api_key || ''}
                      onChange={(e) => setSettings({...settings, kavenegar_api_key: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label>درباره ما</Label>
                    <Textarea
                      value={settings.about_us || ''}
                      onChange={(e) => setSettings({...settings, about_us: e.target.value})}
                      rows={4}
                    />
                  </div>
                  <div>
                    <Label>قوانین و مقررات</Label>
                    <Textarea
                      value={settings.terms_and_conditions || ''}
                      onChange={(e) => setSettings({...settings, terms_and_conditions: e.target.value})}
                      rows={6}
                    />
                  </div>
                  <Button type="submit">ذخیره تنظیمات</Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminDashboard;
