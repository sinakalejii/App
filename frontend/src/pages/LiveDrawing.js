import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Confetti from 'react-confetti';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Users, Timer } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LiveDrawing = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [lottery, setLottery] = useState(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentNumber, setCurrentNumber] = useState('');
  const [winners, setWinners] = useState([]);
  const [showConfetti, setShowConfetti] = useState(false);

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

  const startDrawing = async () => {
    setIsDrawing(true);
    
    // Animation: show random numbers
    const interval = setInterval(() => {
      const randomNum = Math.floor(Math.random() * 1000000).toString().padStart(6, '0');
      setCurrentNumber(randomNum);
    }, 100);

    // Wait 5 seconds then perform actual draw
    setTimeout(async () => {
      clearInterval(interval);
      
      try {
        const response = await axios.post(`${API}/lotteries/${id}/draw`);
        setWinners(response.data.winners);
        setShowConfetti(true);
        toast.success('قرعه‌کشی با موفقیت انجام شد!');
        
        // Stop confetti after 10 seconds
        setTimeout(() => setShowConfetti(false), 10000);
      } catch (error) {
        toast.error(error.response?.data?.detail || 'خطا در انجام قرعه‌کشی');
        setIsDrawing(false);
      }
    }, 5000);
  };

  if (!lottery) {
    return <div className="min-h-screen flex items-center justify-center">در حال بارگذاری...</div>;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900" dir="rtl">
      {showConfetti && <Confetti width={window.innerWidth} height={window.innerHeight} />}
      
      <header className="bg-black/30 backdrop-blur-sm py-4">
        <div className="container mx-auto px-4">
          <Button variant="outline" onClick={() => navigate('/')}>بازگشت</Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto text-center">
          {/* Title */}
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 animate-pulse">
            {lottery.title}
          </h1>
          <p className="text-xl text-white/80 mb-12">{lottery.product_name}</p>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardContent className="pt-6">
                <Users className="w-8 h-8 text-yellow-400 mx-auto mb-2" />
                <div className="text-3xl font-bold text-white">{lottery.sold_tickets}</div>
                <div className="text-white/70">شرکت‌کننده</div>
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardContent className="pt-6">
                <Trophy className="w-8 h-8 text-green-400 mx-auto mb-2" />
                <div className="text-3xl font-bold text-white">{lottery.winners_count}</div>
                <div className="text-white/70">برنده</div>
              </CardContent>
            </Card>

            <Card className="bg-white/10 backdrop-blur-md border-white/20">
              <CardContent className="pt-6">
                <Timer className="w-8 h-8 text-blue-400 mx-auto mb-2" />
                <div className="text-xl font-bold text-white">
                  {new Date(lottery.draw_time).toLocaleTimeString('fa-IR')}
                </div>
                <div className="text-white/70">زمان قرعه‌کشی</div>
              </CardContent>
            </Card>
          </div>

          {/* Drawing Area */}
          {!winners.length ? (
            <Card className="bg-white/10 backdrop-blur-md border-white/20 mb-8">
              <CardHeader>
                <CardTitle className="text-white text-2xl">آماده قرعه‌کشی</CardTitle>
              </CardHeader>
              <CardContent>
                {isDrawing ? (
                  <div className="py-12">
                    <div className="text-6xl md:text-8xl font-bold text-yellow-400 mb-4 animate-bounce">
                      {currentNumber}
                    </div>
                    <p className="text-white text-xl">در حال انتخاب برنده...</p>
                  </div>
                ) : (
                  <Button
                    size="lg"
                    className="text-2xl py-8 px-12 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600"
                    onClick={startDrawing}
                    data-testid="start-drawing-button"
                  >
                    شروع قرعه‌کشی
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-gradient-to-br from-yellow-400 to-orange-500 border-4 border-yellow-300 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-4xl text-white flex items-center justify-center gap-3">
                  <Trophy className="w-12 h-12" />
                  برندگان قرعه‌کشی
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {winners.map((winnerId, index) => (
                    <div
                      key={winnerId}
                      className="bg-white/20 backdrop-blur-sm rounded-lg p-6 text-white text-2xl font-bold"
                      data-testid={`winner-${index}`}
                    >
                      🎉 برنده {index + 1}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default LiveDrawing;
