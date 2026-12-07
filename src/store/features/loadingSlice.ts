import { createSlice } from "@reduxjs/toolkit";

/** API 請求計數：大於 0 就顯示 Loading，由 httpClient 攔截器增減 */
const loadingSlice = createSlice({
  name: "loading",
  initialState: { value: 0 },
  reducers: {
    incremented: (state) => {
      state.value += 1;
    },
    decremented: (state) => {
      state.value = Math.max(0, state.value - 1);
    },
  },
});
export const { incremented, decremented } = loadingSlice.actions;
export default loadingSlice.reducer;
