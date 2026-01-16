import { useQuery } from "@tanstack/react-query";
import { useSupabase } from "@/contexts/SupabaseContext";

export const useRoutineTypes = (selectedProblem) => {
  const { supabase } = useSupabase();

  return useQuery({
    queryKey: ["routine-types", selectedProblem],
    queryFn: async () => {
      if (!selectedProblem || !supabase) {
        return [];
      }

      const { data, error } = await supabase
        .from("products")
        .select("routine_type, routine_type_secondary")
        .contains("skin_problems", [selectedProblem])
        .eq("published", true);

      if (error) {
        console.error('Error fetching routine types:', error);
        throw error;
      }

      // Get unique routine types from both primary and secondary columns
      // This ensures products with secondary routines are available for selection
      const allRoutines = [];
      (data || []).forEach(item => {
        if (item.routine_type) {
          allRoutines.push(item.routine_type);
        }
        if (item.routine_type_secondary) {
          allRoutines.push(item.routine_type_secondary);
        }
      });

      const uniqueRoutines = [...new Set(allRoutines)];
      return uniqueRoutines;
    },
    enabled: !!selectedProblem && !!supabase,
  });
};
