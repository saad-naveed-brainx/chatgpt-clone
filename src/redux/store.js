import { configureStore } from '@reduxjs/toolkit'
import { combineReducers } from '@reduxjs/toolkit'
import authReducer from './slices/AuthSlice'
import chatReducer from './slices/ChatSlice'

const rootReducer = combineReducers({
    auth: authReducer,
    chat: chatReducer,
})

export const store = configureStore({
    reducer: rootReducer,
})

export default store