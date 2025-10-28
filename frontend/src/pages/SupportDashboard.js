import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { MessageSquare, Clock, CheckCircle } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const SupportDashboard = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [reply, setReply] = useState('');

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await axios.get(`${API}/support/tickets`);
      setTickets(response.data.tickets || []);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const handleReply = async () => {
    if (!reply.trim()) {
      toast.error('لطفاً پاسخ خود را وارد کنید');
      return;
    }

    try {
      await axios.post(`${API}/support/tickets/${selectedTicket.id}/reply`, {
        message: reply
      });
      toast.success('پاسخ ارسال شد');
      setReply('');
      fetchTickets();
    } catch (error) {
      toast.error('خطا در ارسال پاسخ');
    }
  };

  const closeTicket = async (ticketId) => {
    try {
      await axios.put(`${API}/support/tickets/${ticketId}/close`);
      toast.success('تیکت بسته شد');
      fetchTickets();
    } catch (error) {
      toast.error('خطا در بستن تیکت');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50" dir="rtl">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">پنل پشتیبانی</h1>
          <Button variant="outline" onClick={() => navigate('/')}>صفحه اصلی</Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-orange-500" />
                تیکت‌های باز
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-orange-600">
                {tickets.filter(t => t.status === 'open').length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-500" />
                در حال بررسی
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-blue-600">
                {tickets.filter(t => t.status === 'in_progress').length}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                بسته شده
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">
                {tickets.filter(t => t.status === 'closed').length}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>تیکت‌های پشتیبانی</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tickets.length === 0 ? (
                <p className="text-center text-gray-500 py-8">تیکتی وجود ندارد</p>
              ) : (
                tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
                    onClick={() => setSelectedTicket(ticket)}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <div className="font-semibold">{ticket.subject}</div>
                        <div className="text-sm text-gray-600">{ticket.user_email}</div>
                      </div>
                      <Badge variant={ticket.status === 'open' ? 'destructive' : ticket.status === 'closed' ? 'success' : 'default'}>
                        {ticket.status === 'open' ? 'باز' : ticket.status === 'closed' ? 'بسته' : 'در حال بررسی'}
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-700">{ticket.message}</p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {selectedTicket && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>پاسخ به تیکت</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="font-semibold mb-2">{selectedTicket.subject}</div>
                  <p>{selectedTicket.message}</p>
                </div>
                
                <Textarea
                  placeholder="پاسخ خود را بنویسید..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={4}
                />
                
                <div className="flex gap-4">
                  <Button onClick={handleReply}>ارسال پاسخ</Button>
                  <Button variant="outline" onClick={() => closeTicket(selectedTicket.id)}>
                    بستن تیکت
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default SupportDashboard;
