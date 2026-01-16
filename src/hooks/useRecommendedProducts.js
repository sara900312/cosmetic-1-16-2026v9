import { useQuery } from "@tanstack/react-query";
import { useSupabase } from "@/contexts/SupabaseContext";

export const useRecommendedProducts = (selectedProblem, selectedRoutine) => {
  const { supabase } = useSupabase();

  return useQuery({
    queryKey: ["recommended-products", selectedProblem, selectedRoutine],
    queryFn: async () => {
      if (!selectedProblem || !selectedRoutine || !supabase) {
        return [];
      }

      // Fetch products that have the selected problem
      const { data, error } = await supabase
        .from("products")
        .select("id, name, description, price, discounted_price, is_discounted, main_image_url, category, subcategory_id, slug, published, short_description, short_description_en, routine_type, routine_type_secondary, stock")
        .contains("skin_problems", [selectedProblem])
        .eq("published", true)
        .limit(50);  // Fetch more to filter client-side for both routine types

      if (error) {
        console.error('Error fetching recommended products:', error);
        throw error;
      }

      // Filter products that match the selected routine (either primary or secondary)
      // This ensures products with routine_type_secondary are also shown
      const filteredProducts = (data || []).filter(product => {
        const routines = [];
        if (product.routine_type) {
          routines.push(product.routine_type);
        }
        if (product.routine_type_secondary) {
          routines.push(product.routine_type_secondary);
        }
        return routines.includes(selectedRoutine);
      });

      // Shuffle products for variety and limit to 12
      const shuffled = filteredProducts
        .sort(() => Math.random() - 0.5)
        .slice(0, 12);

      return shuffled;
    },
    enabled: !!selectedProblem && !!selectedRoutine && !!supabase,
  });
};
