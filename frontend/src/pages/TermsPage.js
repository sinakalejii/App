import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TermsPage = () => {
  const navigate = useNavigate();
  const [terms, setTerms] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await axios.get(`${API}/settings/public`);
      setTerms(response.data.terms_and_conditions || 'قوانین و مقررات');
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50" dir="rtl">
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <Button variant="outline" onClick={() => navigate('/')}>بازگشت به صفحه اصلی</Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12">
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-3xl">قوانین و مقررات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-lg max-w-none" style={{whiteSpace: 'pre-wrap'}}>
              {terms}
              
              <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <h3 className="font-bold text-red-700 mb-2">⚠️ شرایط سنی</h3>
                <p className="text-red-600">
                  شرکت در قرعه‌کشی‌های این سایت تنها برای افراد بالای 18 سال مجاز است.
                  ثبت‌نام افراد زیر 18 سال ممنوع بوده و طبق قوانین جمهوری اسلامی ایران پیگیری می‌شود.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default TermsPage;
