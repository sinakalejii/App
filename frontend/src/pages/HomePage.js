import React, { useState, useEffect, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Trophy, Users, TrendingUp } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const HomePage = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [lotteries, setLotteries] = useState([]);
  const [liveLottery, setLiveLottery] = useState(null);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    fetchLotteries();
    fetchLiveLottery();
    fetchSettings();
  }, []);

  const fetchLotteries = async () => {
    try {
      const response = await axios.get(`${API}/lotteries?status=active`);
      setLotteries(response.data.lotteries || []);
    } catch (error) {
      console.error('Error fetching lotteries:', error);
    }
  };

  const fetchLiveLottery = async () => {
    try {
      const response = await axios.get(`${API}/lotteries/live/current`);
      if (response.data && response.data.id) {
        setLiveLottery(response.data);
      }
    } catch (error) {
      console.error('Error fetching live lottery:', error);
    }
  };

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings/public`);
      setSettings(response.data);
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fa-IR');
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fa-IR').format(amount) + ' تومان';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50 border-b border-blue-100">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2">
            <Trophy className="w-8 h-8 text-blue-600" />
            <h1 className="text-2xl font-bold bg-gradient-to-l from-blue-600 to-purple-600 bg-clip-text text-transparent">
              سیستم قرعه‌کشی
            </h1>
          </Link>
          <nav className="flex items-center gap-4">
            <Link to="/about" className="text-gray-700 hover:text-blue-600 transition-colors">
              درباره ما
            </Link>
            <Link to="/terms" className="text-gray-700 hover:text-blue-600 transition-colors">
              قوانین
            </Link>
            {user ? (
              <Button onClick={() => navigate('/dashboard')} data-testid="dashboard-button">
                داشبورد
              </Button>
            ) : (
              <Button onClick={() => navigate('/auth')} data-testid="login-button">
                ورود / ثبت‌نام
              </Button>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 bg-gradient-to-l from-blue-600 to-purple-600 bg-clip-text text-transparent">
            به قرعه‌کشی آنلاین خوش آمدید
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            شانس خود را برای برنده شدن جوایز ارزشمند امتحان کنید
          </p>
        </div>

        {/* Live Lottery */}
        {liveLottery && (
          <Card className="mb-12 border-2 border-blue-400 shadow-xl" data-testid="live-lottery-card">
            <CardHeader className="bg-gradient-to-l from-blue-500 to-purple-500 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <Badge className="bg-red-500 animate-pulse mb-2">زنده</Badge>
                  <CardTitle className="text-2xl">{liveLottery.title}</CardTitle>
                  <CardDescription className="text-white/90">
                    {liveLottery.product_name}
                  </CardDescription>
                </div>
                <TrendingUp className="w-12 h-12" />
              </div>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {formatCurrency(liveLottery.ticket_price)}
                  </div>
                  <div className="text-sm text-gray-600">قیمت هر بلیط</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">
                    {liveLottery.sold_tickets} / {liveLottery.max_tickets}
                  </div>
                  <div className="text-sm text-gray-600">بلیط فروخته شده</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {liveLottery.winners_count}
                  </div>
                  <div className="text-sm text-gray-600">تعداد برندگان</div>
                </div>
              </div>
              <Button
                className="w-full mt-6"
                size="lg"
                onClick={() => navigate(`/lottery/${liveLottery.id}`)}
                data-testid="view-live-lottery-button"
              >
                مشاهده جزئیات و خرید بلیط
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Active Lotteries */}
        <div>
          <h3 className="text-2xl font-bold mb-6">قرعه‌کشی‌های فعال</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lotteries.map((lottery) => (
              <Card key={lottery.id} className="hover:shadow-lg transition-shadow" data-testid={`lottery-card-${lottery.id}`}>
                {lottery.image_url && (
                  <img
                    src={lottery.image_url}
                    alt={lottery.title}
                    className="w-full h-48 object-cover rounded-t-lg"
                  />
                )}
                <CardHeader>
                  <CardTitle className="text-xl">{lottery.title}</CardTitle>
                  <CardDescription>{lottery.product_name}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">قیمت بلیط:</span>
                      <span className="font-bold text-blue-600">
                        {formatCurrency(lottery.ticket_price)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">بلیط فروخته شده:</span>
                      <span className="font-semibold">
                        {lottery.sold_tickets} / {lottery.max_tickets}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Clock className="w-4 h-4" />
                      پایان: {formatDate(lottery.end_time)}
                    </div>
                    <Button
                      className="w-full mt-4"
                      onClick={() => navigate(`/lottery/${lottery.id}`)}
                      data-testid={`view-lottery-button-${lottery.id}`}
                    >
                      مشاهده جزئیات
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-white py-16">
        <div className="container mx-auto px-4">
          <h3 className="text-3xl font-bold text-center mb-12">چرا ما را انتخاب کنید؟</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trophy className="w-8 h-8 text-blue-600" />
              </div>
              <h4 className="text-xl font-bold mb-2">قرعه‌کشی عادلانه</h4>
              <p className="text-gray-600">سیستم قرعه‌کشی کاملاً تصادفی و شفاف</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-purple-600" />
              </div>
              <h4 className="text-xl font-bold mb-2">امتیاز وفاداری</h4>
              <p className="text-gray-600">با شرکت مکرر، شانس برنده شدن خود را افزایش دهید</p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-green-600" />
              </div>
              <h4 className="text-xl font-bold mb-2">پرداخت سریع</h4>
              <p className="text-gray-600">پرداخت امن و سریع برندگان</p>
            </div>
          </div>
        </div>
      </section>

      {/* Legal Badges */}
      {settings.legal_badges && Object.keys(settings.legal_badges).length > 0 && (
        <section className="bg-gray-50 py-8 border-t">
          <div className="container mx-auto px-4">
            <div className="flex justify-center gap-6 flex-wrap">
              {Object.entries(settings.legal_badges).map(([key, badge]) => (
                badge.enabled && (
                  <div key={key} className="text-center">
                    {badge.image_url && (
                      <img src={badge.image_url} alt={badge.name} className="h-20 mx-auto" />
                    )}
                    <p className="text-xs text-gray-600 mt-2">{badge.name}</p>
                  </div>
                )
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm">
            © 2025 سیستم قرعه‌کشی. تمامی حقوق محفوظ است.
          </p>
          <p className="text-xs text-gray-400 mt-2">
            استفاده از این سایت به منزله پذیرش{' '}
            <Link to="/terms" className="underline">قوانین و مقررات</Link> است.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;