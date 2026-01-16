import React, { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronRight, RotateCcw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { SkinProblemSelector } from "@/components/recommendations/SkinProblemSelector";
import { RoutineTypeSelector } from "@/components/recommendations/RoutineTypeSelector";
import { RecommendedProductsGrid } from "@/components/recommendations/RecommendedProductsGrid";
import { useSkinProblems } from "@/hooks/useSkinProblems";
import { useRoutineTypes } from "@/hooks/useRoutineTypes";
import { useRecommendedProducts } from "@/hooks/useRecommendedProducts";

const steps = [
  { number: 1, title: "مشكلة البشرة" },
  { number: 2, title: "نوع الروتين" },
  { number: 3, title: "المنتجات" },
];

const RecommendationPageNew = () => {
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [selectedRoutine, setSelectedRoutine] = useState(null);
  const [currentStep, setCurrentStep] = useState(1);

  const { data: skinProblems = [], isLoading: loadingProblems } = useSkinProblems();
  const { data: routineTypes = [], isLoading: loadingRoutines } = useRoutineTypes(selectedProblem);
  const { data: products = [], isLoading: loadingProducts } = useRecommendedProducts(selectedProblem, selectedRoutine);

  const handleProblemSelect = useCallback((problem) => {
    setSelectedProblem(problem);
    setSelectedRoutine(null);
    setCurrentStep(2);
  }, []);

  const handleRoutineSelect = useCallback((routine) => {
    setSelectedRoutine(routine);
    setCurrentStep(3);
  }, []);

  const handleReset = useCallback(() => {
    setSelectedProblem(null);
    setSelectedRoutine(null);
    setCurrentStep(1);
  }, []);

  const goBack = useCallback(() => {
    if (currentStep === 3) {
      setSelectedRoutine(null);
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setSelectedProblem(null);
      setCurrentStep(1);
    }
  }, [currentStep]);

  const getSelectedProblemData = () => {
    return skinProblems.find(p => p.id === selectedProblem);
  };

  const getRoutineLabel = (routine) => {
    const labels = {
      morning: "🌅 صباحي",
      night: "🌙 ليلي",
      special: "✨ خاص",
    };
    return labels[routine] || routine;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-white to-rose-50">
      <Header />

      <AnimatePresence mode="wait">
        {currentStep === 1 ? (
          <motion.div
            key="problems"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4"
          >
            <div className="max-w-6xl mx-auto">
              {/* Header */}
              <motion.div
                initial={{ y: -20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="text-center mb-16"
              >
                <h1 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
                  🧴 أداة التوصيات الذكية
                </h1>
                <p className="text-lg text-gray-600 max-w-2xl mx-auto">
                  دعيها تساعدك في اختيار المنتجات المثالية لبشرتك
                </p>
              </motion.div>

              {/* Step Indicator */}
              <div className="flex justify-center items-center gap-4 mb-12">
                <div className="h-2 w-8 bg-gradient-to-r from-pink-400 to-rose-400 rounded-full"></div>
                <span className="text-sm font-semibold text-gray-600">الخطوة 1: اختاري مشكلتك</span>
              </div>

              {/* Problems Grid */}
              <SkinProblemSelector
                problems={skinProblems}
                selected={selectedProblem}
                onSelect={handleProblemSelect}
                isLoading={loadingProblems}
              />
            </div>
          </motion.div>
        ) : currentStep === 2 ? (
          <motion.div
            key="routines"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4"
          >
            <div className="max-w-4xl mx-auto">
              {/* Back Button & Header */}
              <motion.button
                onClick={() => setCurrentStep(1)}
                className="mb-8 text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-2"
                whileHover={{ x: -4 }}
              >
                <ChevronRight className="h-5 w-5 rotate-180" />
                عودة
              </motion.button>

              {/* Selected Problem Card */}
              <motion.div
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="mb-12 p-6 rounded-2xl bg-gradient-to-r from-pink-100 to-rose-100 border-2 border-pink-300"
              >
                <div className="flex items-center gap-4">
                  <span className="text-5xl">{getSelectedProblemData()?.emoji || "💊"}</span>
                  <div>
                    <h2 className="text-2xl font-bold text-gray-900">
                      {getSelectedProblemData()?.name_ar || getSelectedProblemData()?.name_en}
                    </h2>
                    {getSelectedProblemData()?.description && (
                      <p className="text-gray-700 mt-1">
                        {getSelectedProblemData().description}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>

              {/* Step Indicator */}
              <div className="flex justify-center items-center gap-4 mb-12">
                <div className="h-2 w-8 bg-gradient-to-r from-pink-400 to-rose-400 rounded-full"></div>
                <span className="text-sm font-semibold text-gray-600">الخطوة 2: اختاري وقت الروتين</span>
              </div>

              {/* Routines Grid */}
              <RoutineTypeSelector
                routines={routineTypes}
                selected={selectedRoutine}
                onSelect={handleRoutineSelect}
                isLoading={loadingRoutines}
              />
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="products"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="min-h-[calc(100vh-80px)] py-12 px-4"
          >
            <div className="max-w-7xl mx-auto">
              {/* Back Button & Header */}
              <motion.button
                onClick={handleReset}
                className="mb-8 text-pink-600 hover:text-pink-700 font-semibold flex items-center gap-2"
                whileHover={{ x: -4 }}
              >
                <ChevronRight className="h-5 w-5 rotate-180" />
                ابدأ من جديد
              </motion.button>

              {/* Selected Problem & Routine Info */}
              <motion.div
                initial={{ y: -10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                className="mb-12"
              >
                <div className="flex flex-col md:flex-row items-start md:items-center gap-6 p-6 rounded-2xl bg-gradient-to-r from-pink-100 to-rose-100 border-2 border-pink-300">
                  <div className="flex items-center gap-4 flex-1">
                    <span className="text-4xl">{getSelectedProblemData()?.emoji || "💊"}</span>
                    <div>
                      <h2 className="text-2xl font-bold text-gray-900">
                        {getSelectedProblemData()?.name_ar || getSelectedProblemData()?.name_en}
                      </h2>
                      <div className="flex items-center gap-2 mt-2">
                        <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                          selectedRoutine === "morning"
                            ? "bg-gray-100 text-gray-800"
                            : selectedRoutine === "night"
                            ? "bg-indigo-100 text-indigo-800"
                            : "bg-purple-100 text-purple-800"
                        }`}>
                          {getRoutineLabel(selectedRoutine)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-gray-700 mb-2 font-medium">المنتجات المقترحة:</p>
                    <p className="text-3xl font-bold text-pink-600">{products.length}</p>
                  </div>
                </div>
              </motion.div>

              {/* Products Grid */}
              <RecommendedProductsGrid
                products={products}
                isLoading={loadingProducts}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
};

export default RecommendationPageNew;
