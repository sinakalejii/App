import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { LogOut, Ticket, Bell, Trophy, Star } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const UserDashboard = () => {
  const { user, logout, fetchUser } = useContext(AuthContext);
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [lotteries, setLotteries] = useState([]);

  useEffect(() => {
    fetchTickets();
    fetchNotifications();
    fetchLotteries();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await axios.get(`${API}/user/tickets`);
      setTickets(response.data.tickets || []);
    } catch (error) {
      console.error('Error fetching tickets:', error);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await axios.get(`${API}/user/notifications`);
      setNotifications(response.data.notifications || []);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  const fetchLotteries = async () => {
    try {
      const response = await axios.get(`${API}/lotteries`);
      setLotteries(response.data.lotteries || []);
    } catch (error) {
      console.error('Error fetching lotteries:', error);
    }
  };

  const handlePaySubscription = async () => {
    try {
      const response = await axios.post(`${API}/payment/subscription`);
      toast.success(response.data.message);
      fetchUser();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'خطا در پرداخت');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50" dir="rtl">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">داشبورد کاربر</h1>
            <p className="text-sm text-gray-600">خوش آمدید {user?.full_name}</p>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => navigate('/')} data-testid="home-button">
              صفحه اصلی
            </Button>
            <Button variant="outline" onClick={logout} data-testid="logout-button">
              <LogOut className="w-4 h-4 ml-2" />
              خروج
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card data-testid="subscription-card">
            <CardHeader>
              <CardTitle className="text-lg">وضعیت اشتراک</CardTitle>
            </CardHeader>
            <CardContent>
              {user?.subscription_paid ? (
                <Badge className="bg-green-500">فعال</Badge>
              ) : (
                <div>
                  <Badge variant="destructive" className="mb-2">غیرفعال</Badge>
                  <Button size="sm" onClick={handlePaySubscription} data-testid="pay-subscription-button">
                    پرداخت اشتراک
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card data-testid="points-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500" />
                امتیاز شما
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600">{user?.points || 0}</div>
              <p className="text-xs text-gray-600 mt-1">با شرکت بیشتر، شانس بیشتر</p>
            </CardContent>
          </Card>

          <Card data-testid="tickets-count-card">
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Ticket className="w-5 h-5 text-blue-500" />
                بلیط‌های من
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">{tickets.length}</div>
              <p className="text-xs text-gray-600 mt-1">تعداد کل بلیط‌ها</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="tickets" className="space-y-6">
          <TabsList className="grid w-full md:w-auto grid-cols-3 md:inline-flex">
            <TabsTrigger value="tickets" data-testid="tickets-tab">
              <Ticket className="w-4 h-4 ml-2" />
              بلیط‌های من
            </TabsTrigger>
            <TabsTrigger value="notifications" data-testid="notifications-tab">
              <Bell className="w-4 h-4 ml-2" />
              اعلان‌ها
              {notifications.filter(n => !n.is_read).length > 0 && (
                <Badge className="mr-2" variant="destructive">
                  {notifications.filter(n => !n.is_read).length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="lotteries" data-testid="lotteries-tab">
              <Trophy className="w-4 h-4 ml-2" />
              قرعه‌کشی‌ها
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tickets">
            <Card>
              <CardHeader>
                <CardTitle>بلیط‌های خریداری شده</CardTitle>
                <CardDescription>لیست تمام بلیط‌هایی که خریداری کرده‌اید</CardDescription>
              </CardHeader>
              <CardContent>
                {tickets.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">هنوز بلیطی خریداری نکرده‌اید</p>
                ) : (
                  <div className="space-y-4">
                    {tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="flex justify-between items-center p-4 border rounded-lg hover:bg-gray-50"
                        data-testid={`ticket-${ticket.id}`}
                      >
                        <div>
                          <div className="font-semibold">شماره بلیط: {ticket.ticket_number}</div>
                          <div className="text-sm text-gray-600">
                            تاریخ خرید: {formatDate(ticket.purchase_time)}
                          </div>
                        </div>
                        {ticket.is_winner && (
                          <Badge className="bg-green-500">
                            <Trophy className="w-4 h-4 ml-1" />
                            برنده!
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications">
            <Card>
              <CardHeader>
                <CardTitle>اعلان‌ها</CardTitle>
                <CardDescription>پیام‌ها و اعلان‌های سیستم</CardDescription>
              </CardHeader>
              <CardContent>
                {notifications.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">اعلانی وجود ندارد</p>
                ) : (
                  <div className="space-y-4">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 border rounded-lg ${
                          notification.is_read ? 'bg-white' : 'bg-blue-50 border-blue-200'
                        }`}
                        data-testid={`notification-${notification.id}`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="font-semibold">{notification.title}</div>
                            <div className="text-sm text-gray-600 mt-1">{notification.message}</div>
                            <div className="text-xs text-gray-400 mt-2">
                              {formatDate(notification.created_at)}
                            </div>
                          </div>
                          {!notification.is_read && (
                            <Badge variant="default">جدید</Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="lotteries">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {lotteries.map((lottery) => (
                <Card key={lottery.id} className="hover:shadow-lg transition-shadow" data-testid={`lottery-card-${lottery.id}`}>
                  <CardHeader>
                    <CardTitle className="text-lg">{lottery.title}</CardTitle>
                    <CardDescription>{lottery.product_name}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>قیمت:</span>
                        <span className="font-semibold">{formatCurrency(lottery.ticket_price)}</span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span>بلیط فروخته شده:</span>
                        <span>{lottery.sold_tickets} / {lottery.max_tickets}</span>
                      </div>
                      <Button
                        className="w-full mt-4"
                        onClick={() => navigate(`/lottery/${lottery.id}`)}
                        data-testid={`view-lottery-${lottery.id}`}
                      >
                        مشاهده جزئیات
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default UserDashboard;
