import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Plus, Trophy } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const OrganizerDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [lotteries, setLotteries] = useState([]);
  const [showCreate, setShowCreate] = useState(false);
  const [newLottery, setNewLottery] = useState({
    title: '',
    description: '',
    product_name: '',
    total_amount: '',
    ticket_price: '',
    max_tickets: '',
    start_time: '',
    end_time: '',
    draw_time: '',
    winners_count: 1
  });

  useEffect(() => {
    fetchLotteries();
  }, []);

  const fetchLotteries = async () => {
    try {
      const response = await axios.get(`${API}/lotteries`);
      const myLotteries = response.data.lotteries.filter(l => l.organizer_id === user.id);
      setLotteries(myLotteries);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleCreateLottery = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/lotteries`, newLottery);
      toast.success('قرعه‌کشی با موفقیت ایجاد شد و در انتظار تایید مدیر است');
      setShowCreate(false);
      fetchLotteries();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'خطا در ایجاد قرعه‌کشی');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50" dir="rtl">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">پنل برگزارکننده</h1>
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => navigate('/')}>صفحه اصلی</Button>
            <Button variant="outline" onClick={logout}>خروج</Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold">قرعه‌کشی‌های من</h2>
          <Dialog open={showCreate} onOpenChange={setShowCreate}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="w-4 h-4 ml-2" />
                ایجاد قرعه‌کشی جدید
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>ایجاد قرعه‌کشی جدید</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateLottery} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>عنوان قرعه‌کشی</Label>
                    <Input required value={newLottery.title} onChange={(e) => setNewLottery({...newLottery, title: e.target.value})} />
                  </div>
                  <div>
                    <Label>نام محصول</Label>
                    <Input required value={newLottery.product_name} onChange={(e) => setNewLottery({...newLottery, product_name: e.target.value})} />
                  </div>
                </div>
                <div>
                  <Label>توضیحات</Label>
                  <Textarea required value={newLottery.description} onChange={(e) => setNewLottery({...newLottery, description: e.target.value})} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>مبلغ کل (تومان)</Label>
                    <Input type="number" required value={newLottery.total_amount} onChange={(e) => setNewLottery({...newLottery, total_amount: e.target.value})} />
                  </div>
                  <div>
                    <Label>قیمت هر بلیط (تومان)</Label>
                    <Input type="number" required value={newLottery.ticket_price} onChange={(e) => setNewLottery({...newLottery, ticket_price: e.target.value})} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>حداکثر تعداد بلیط</Label>
                    <Input type="number" required value={newLottery.max_tickets} onChange={(e) => setNewLottery({...newLottery, max_tickets: e.target.value})} />
                  </div>
                  <div>
                    <Label>تعداد برندگان</Label>
                    <Input type="number" required value={newLottery.winners_count} onChange={(e) => setNewLottery({...newLottery, winners_count: e.target.value})} />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>زمان شروع</Label>
                    <Input type="datetime-local" required value={newLottery.start_time} onChange={(e) => setNewLottery({...newLottery, start_time: e.target.value})} />
                  </div>
                  <div>
                    <Label>زمان پایان</Label>
                    <Input type="datetime-local" required value={newLottery.end_time} onChange={(e) => setNewLottery({...newLottery, end_time: e.target.value})} />
                  </div>
                  <div>
                    <Label>زمان قرعه‌کشی</Label>
                    <Input type="datetime-local" required value={newLottery.draw_time} onChange={(e) => setNewLottery({...newLottery, draw_time: e.target.value})} />
                  </div>
                </div>
                <Button type="submit" className="w-full">ایجاد قرعه‌کشی</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {lotteries.map((lottery) => (
            <Card key={lottery.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5" />
                  {lottery.title}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>وضعیت:</span>
                    <span className="font-semibold">{lottery.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>تایید شده:</span>
                    <span className={lottery.approved ? 'text-green-600' : 'text-red-600'}>
                      {lottery.approved ? 'بله' : 'خیر'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>بلیط فروخته شده:</span>
                    <span>{lottery.sold_tickets} / {lottery.max_tickets}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

export default OrganizerDashboard;
