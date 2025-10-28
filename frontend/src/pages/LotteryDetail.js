import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Trophy, Clock, Ticket, Users } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LotteryDetail = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [lottery, setLottery] = useState(null);

  useEffect(() => {
    fetchLottery();
  }, [id]);

  const fetchLottery = async () => {
    try {
      const response = await axios.get(`${API}/lotteries/${id}`);
      setLottery(response.data);
    } catch (error) {
      toast.error('قرعه‌کشی یافت نشد');
      navigate('/');
    }
  };

  const handleBuyTicket = async () => {
    if (!user) {
      toast.error('لطفاً ابتدا وارد شوید');
      navigate('/auth');
      return;
    }

    try {
      const response = await axios.post(`${API}/lotteries/${id}/buy-ticket`);
      toast.success(response.data.message);
      fetchLottery();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'خطا در خرید بلیط');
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

  if (!lottery) {
    return <div className="min-h-screen flex items-center justify-center">در حال بارگذاری...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50" dir="rtl">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <Button variant="outline" onClick={() => navigate('/')}>بازگشت</Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-3xl mb-2">{lottery.title}</CardTitle>
                <p className="text-xl text-gray-600">{lottery.product_name}</p>
              </div>
              <Badge className={lottery.status === 'active' ? 'bg-green-500' : 'bg-gray-500'}>
                {lottery.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-2">توضیحات:</h3>
              <p className="text-gray-700">{lottery.description}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Ticket className="w-5 h-5 text-blue-600" />
                    <span className="font-semibold">قیمت هر بلیط</span>
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {formatCurrency(lottery.ticket_price)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Users className="w-5 h-5 text-purple-600" />
                    <span className="font-semibold">بلیط فروخته شده</span>
                  </div>
                  <div className="text-2xl font-bold text-purple-600">
                    {lottery.sold_tickets} / {lottery.max_tickets}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Trophy className="w-5 h-5 text-yellow-600" />
                    <span className="font-semibold">تعداد برندگان</span>
                  </div>
                  <div className="text-2xl font-bold text-yellow-600">
                    {lottery.winners_count}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3 mb-2">
                    <Clock className="w-5 h-5 text-green-600" />
                    <span className="font-semibold">زمان قرعه‌کشی</span>
                  </div>
                  <div className="text-sm font-bold text-green-600">
                    {formatDate(lottery.draw_time)}
                  </div>
                </CardContent>
              </Card>
            </div>

            {lottery.status === 'active' && (
              <Button
                size="lg"
                className="w-full"
                onClick={handleBuyTicket}
                data-testid="buy-ticket-button"
              >
                خرید بلیط
              </Button>
            )}

            {lottery.status === 'completed' && lottery.winners.length > 0 && (
              <Card className="bg-green-50 border-green-200">
                <CardHeader>
                  <CardTitle className="text-green-700">برندگان قرعه‌کشی</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {lottery.winners.map((winnerId, index) => (
                      <div key={winnerId} className="flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-yellow-500" />
                        <span>برنده {index + 1}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LotteryDetail;
