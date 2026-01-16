import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Phone,
  Clock,
  AlertCircle,
  Loader,
  X,
  MapPin,
  User,
  DollarSign,
  Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import OrderStatusStepper from '@/components/orders/OrderStatusStepper';
import { useSupabase } from '@/contexts/SupabaseContext';
import { toast } from '@/components/ui/use-toast';
import useOrderRealtimeSubscription from '@/hooks/useOrderRealtimeSubscription';
import {
  fetchOrderByIdAndPhone,
  checkCancellationEligibility,
  formatTimeRemaining,
  formatPrice,
  getStatusLabel,
  cancelOrder,
} from '@/lib/orderTrackingService';

const OrderTrackingPage = () => {
  const { supabase } = useSupabase();
  const [orderCode, setOrderCode] = useState(() => {
    // Load from localStorage on mount
    return localStorage.getItem('orderTrackingCode') || '';
  });
  const [phoneNumber, setPhoneNumber] = useState(() => {
    // Load from localStorage on mount
    return localStorage.getItem('orderTrackingPhone') || '';
  });
  const [order, setOrder] = useState(() => {
    // Load saved order data from localStorage on mount
    const saved = localStorage.getItem('orderTrackingData');
    return saved ? JSON.parse(saved) : null;
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancellationNotes, setCancellationNotes] = useState('');
  const [showSearchForm, setShowSearchForm] = useState(() => {
    // Show search form if no order is loaded
    return !localStorage.getItem('orderTrackingData');
  });

  // Setup realtime subscription for order updates
  // This will automatically update the order display when status changes
  useOrderRealtimeSubscription(
    order?.id,
    (updatedOrder) => {
      console.log('🔄 Order updated via realtime:', updatedOrder);
      setOrder(updatedOrder);
      // Update localStorage with the latest data
      localStorage.setItem('orderTrackingData', JSON.stringify(updatedOrder));
      // Show notification of status change
      if (updatedOrder.order_status !== order?.order_status) {
        toast({
          title: 'تحديث الطلب',
          description: `تم تحديث حالة الطلب إلى: ${getStatusLabel(updatedOrder.order_status)}`,
          variant: 'default',
        });
      }
    }
  );

  const handleSearch = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Require both order code and phone number
      if (!orderCode.trim() || !phoneNumber.trim()) {
        toast({
          title: 'خطأ',
          description: 'يرجى إدخال رقم الطلب ورقم الهاتف',
          variant: 'destructive',
        });
        setIsLoading(false);
        return;
      }

      const fetchedOrder = await fetchOrderByIdAndPhone(supabase, orderCode, phoneNumber);

      if (fetchedOrder) {
        setOrder(fetchedOrder);
        // Save to localStorage for persistence
        localStorage.setItem('orderTrackingCode', orderCode);
        localStorage.setItem('orderTrackingPhone', phoneNumber);
        localStorage.setItem('orderTrackingData', JSON.stringify(fetchedOrder));
        setShowSearchForm(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        toast({
          title: 'نجح',
          description: 'تم العثور على الطلب',
        });
      } else {
        setOrder(null);
        localStorage.removeItem('orderTrackingCode');
        localStorage.removeItem('orderTrackingPhone');
        localStorage.removeItem('orderTrackingData');
        toast({
          title: 'لم يتم العثور على الطلب',
          description: 'تحقق من البيانات المدخلة وحاول مرة أخرى',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Search error:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء البحث عن الطلب',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearSearch = () => {
    setOrder(null);
    setOrderCode('');
    setPhoneNumber('');
    setCancellationNotes('');
    setShowCancelModal(false);
    setShowSearchForm(true);
    // Clear localStorage
    localStorage.removeItem('orderTrackingCode');
    localStorage.removeItem('orderTrackingPhone');
    localStorage.removeItem('orderTrackingData');
  };

  const handleCancelOrder = async () => {
    if (!order) return;

    setIsCancelling(true);
    try {
      const result = await cancelOrder({
        orderId: order.id,
        cancellationReason: cancellationNotes || 'Cancelled by customer within allowed window',
      });

      if (result.success) {
        toast({
          title: 'تم الإلغاء بنجاح',
          description: result.message,
        });
        setShowCancelModal(false);
        setCancellationNotes('');
        // Refresh order data
        const updatedOrder = await fetchOrderByIdAndPhone(supabase, orderCode, phoneNumber);
        if (updatedOrder) {
          setOrder(updatedOrder);
          // Update localStorage with refreshed data
          localStorage.setItem('orderTrackingData', JSON.stringify(updatedOrder));
        }
      } else {
        toast({
          title: 'فشل الإلغاء',
          description: result.message,
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Cancellation error:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ أثناء محاولة إلغاء الطلب',
        variant: 'destructive',
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const canCancelOrder =
    order &&
    order.order_status === 'pending' &&
    checkCancellationEligibility(order.created_at).canCancel;

  const cancellationEligibility =
    order && checkCancellationEligibility(order.created_at);

  return (
    <div className="flex flex-col min-h-screen bg-gray-50">
      <Header />

      <main className="flex-1 py-12 px-4 md:px-8">
        <div className="max-w-4xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-3">
              تتبع طلبك
            </h1>
            <p className="text-lg text-gray-600">
              ابحث عن طلبك لمعرفة حالة التسليم والمزيد من المعلومات
            </p>
          </motion.div>

          {/* Search Section */}
          <AnimatePresence>
            {showSearchForm && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: 0.1 }}
                className="bg-white rounded-xl shadow-lg p-8 mb-8"
              >
                <form onSubmit={handleSearch} className="space-y-6">
                  <div className="space-y-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        value={orderCode}
                        onChange={(e) => setOrderCode(e.target.value.toUpperCase())}
                        placeholder="أدخل رقم الطلب (مثل: FAST123)"
                        className="w-full py-3 pl-10 pr-4 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-pink-500 transition"
                      />
                    </div>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="أدخل رقم الهاتف"
                        className="w-full py-3 pl-10 pr-4 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-pink-500 transition"
                      />
                    </div>
                  </div>

                  {/* Search Button */}
                  <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-pink-500 hover:bg-pink-600 text-white py-3 rounded-lg font-semibold transition-all"
                  >
                    {isLoading ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        جاري البحث...
                      </>
                    ) : (
                      <>
                        <Search className="w-4 h-4 mr-2" />
                        بحث
                      </>
                    )}
                  </Button>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Order Details */}
          <AnimatePresence>
            {order && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="space-y-8"
              >
                {/* Order Header Card */}
                <div className="bg-gradient-to-r from-pink-50 to-rose-50 border-2 border-pink-300 rounded-xl p-6 md:p-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <p className="text-gray-600 text-sm mb-1">رقم الطلب</p>
                      <p className="text-2xl md:text-3xl font-bold text-gray-900">
                        {order.order_code}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-gray-600 text-sm mb-1">الحالة</p>
                      <p className="text-2xl md:text-3xl font-bold text-pink-600">
                        {getStatusLabel(order.order_status)}
                      </p>
                    </div>
                  </div>
                  {/* Clear Search Button */}
                  <Button
                    onClick={handleClearSearch}
                    className="w-full bg-gray-400 hover:bg-gray-500 text-white py-2 rounded-lg font-semibold transition-all"
                  >
                    <X className="w-4 h-4 mr-2" />
                    إلغاء البحث والبحث عن طلب آخر
                  </Button>
                </div>

                {/* Order Status Stepper */}
                <div className="bg-white rounded-xl shadow-lg p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    حالة الطلب
                  </h2>
                  <OrderStatusStepper
                    currentStatus={order.order_status}
                    showDescription={true}
                  />
                </div>

                {/* Cancellation Warning/Button */}
                {cancellationEligibility && (
                  <AnimatePresence>
                    {!canCancelOrder &&
                      order.order_status !== 'cancelled' && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="bg-red-50 border-2 border-red-300 rounded-xl p-6 md:p-8"
                        >
                          <div className="flex gap-4">
                            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                            <div>
                              <h3 className="text-lg font-bold text-red-900 mb-2">
                                لا يمكن إلغاء هذا الطلب
                              </h3>
                              <p className="text-sm text-red-700">
                                إذا كنت تواجه أي مشكلة، يرجى التواصل مع دعم
                                Cosmetik على الرقم:{' '}
                                <a
                                  href="https://wa.me/9647776845909"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-bold text-red-900 hover:text-red-800 underline"
                                >
                                  +9647776845909
                                </a>
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}

                    {canCancelOrder && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-6 md:p-8"
                      >
                        <div className="flex gap-4">
                          <Clock className="w-6 h-6 text-yellow-600 flex-shrink-0 mt-1" />
                          <div>
                            <h3 className="text-lg font-bold text-yellow-900 mb-2">
                              يمكن إلغاء هذا الطلب
                            </h3>
                            <p className="text-yellow-800 mb-4">
                              لديك {formatTimeRemaining(
                                cancellationEligibility.hoursRemaining
                              )}{' '}
                              لإلغاء الطلب
                            </p>
                            <Button
                              onClick={() => setShowCancelModal(true)}
                              className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2 px-6 rounded-lg transition-all"
                            >
                              إلغاء الطلب
                            </Button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}

                {/* Order Details Grid */}
                <div className="bg-white rounded-xl shadow-lg p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">
                    تفاصيل الطلب
                  </h2>

                  {/* Centered Customer Name */}
                  <div className="text-center mb-8">
                    <div className="flex justify-center mb-3">
                      <User className="w-6 h-6 text-pink-600" />
                    </div>
                    <p className="text-gray-600 text-sm mb-1">اسم العميل</p>
                    <p className="text-3xl font-bold text-gray-900">
                      {order.customer_name}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    {/* Customer Info */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Phone className="w-5 h-5 text-pink-600" />
                        <div>
                          <p className="text-gray-600 text-sm">رقم الهاتف</p>
                          <p className="font-semibold text-gray-900">
                            {order.customer_phone}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <MapPin className="w-5 h-5 text-pink-600" />
                        <div>
                          <p className="text-gray-600 text-sm">
                            العنوان
                          </p>
                          <p className="font-semibold text-gray-900">
                            {order.customer_address && order.customer_address !== 'محافظات أخرى'
                              ? order.customer_address
                              : order.customer_address}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Order Info */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-3">
                        <Clock className="w-5 h-5 text-pink-600" />
                        <div>
                          <p className="text-gray-600 text-sm">تاريخ الطلب</p>
                          <p className="font-semibold text-gray-900">
                            {new Date(order.created_at).toLocaleDateString(
                              'ar-IQ'
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <DollarSign className="w-5 h-5 text-pink-600" />
                        <div>
                          <p className="text-gray-600 text-sm">الإجمالي</p>
                          <p className="font-semibold text-gray-900">
                            {formatPrice(order.total_amount)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Order Items */}
                  {order.order_items && order.order_items.length > 0 && (
                    <div className="mt-8 pt-8 border-t-2 border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">
                        المنتجات
                      </h3>
                      <div className="space-y-3">
                        {order.order_items.map((item) => (
                          <div
                            key={item.id}
                            className="flex justify-between items-center p-4 bg-gray-50 rounded-lg"
                          >
                            <div>
                              <p className="font-semibold text-gray-900">
                                {item.product_name}
                              </p>
                              <p className="text-sm text-gray-600">
                                الكمية: {item.quantity}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-semibold text-gray-900">
                                {formatPrice(
                                  (item.discounted_price ||
                                    item.price) * item.quantity
                                )}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Notes */}
                  {order.customer_notes && (
                    <div className="mt-8 pt-8 border-t-2 border-gray-200">
                      <h3 className="text-lg font-bold text-gray-900 mb-2">
                        ملاحظاتك
                      </h3>
                      <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
                        {order.customer_notes}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* No Order Message */}
          {!order && !isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 text-gray-600"
            >
              <Package className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <p className="text-lg">ابدأ البحث عن طلبك أعلاه</p>
            </motion.div>
          )}
        </div>
      </main>

      {/* Cancel Order Modal */}
      <AnimatePresence>
        {showCancelModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-xl shadow-2xl max-w-md w-full p-8"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-2xl font-bold text-gray-900">
                  إلغاء الطلب
                </h3>
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <p className="text-gray-600 mb-6">
                هل أنت متأكد من رغبتك في إلغاء هذا الطلب؟ سيتم معالجة استرجاع
                المبلغ خلال 3-5 أيام عمل.
              </p>

              <textarea
                value={cancellationNotes}
                onChange={(e) => setCancellationNotes(e.target.value)}
                placeholder="(اختياري) شارك السبب معنا..."
                className="w-full border-2 border-gray-300 rounded-lg p-3 mb-6 focus:outline-none focus:border-pink-500 text-right resize-none"
                rows="3"
              />

              <div className="flex gap-3">
                <Button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-900 font-semibold py-2 rounded-lg transition-all"
                >
                  الرجوع
                </Button>
                <Button
                  onClick={handleCancelOrder}
                  disabled={isCancelling}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold py-2 rounded-lg transition-all"
                >
                  {isCancelling ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      جاري الإلغاء...
                    </>
                  ) : (
                    'تأكيد الإلغاء'
                  )}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default OrderTrackingPage;
