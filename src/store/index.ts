import { configureStore } from "@reduxjs/toolkit";
import loadingReducer from "./features/loadingSlice";

const store = configureStore({ reducer: { loading: loadingReducer } });
export type RootState = ReturnType<typeof store.getState>;
export default store;
