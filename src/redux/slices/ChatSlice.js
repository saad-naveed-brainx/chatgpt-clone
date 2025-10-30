import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../api/client";


const fetchConversations = createAsyncThunk('chat/fetchConversations', async (_, { rejectWithValue }) => {
    try {
        const response = await api.get('/c/get-all-conversations');
        return response.conversations;
    } catch (error) {
        return rejectWithValue(error.message || 'Failed to fetch conversations');
    }
})

const initialState = {
    conversations: [],
    isLoading: true,
    status: '',
}

const chatSlice = createSlice({
    name: 'chatSlice',
    initialState,
    reducers: {
        getConversations: (state, action) => {
            state.conversations = action.payload;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchConversations.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(fetchConversations.fulfilled, (state, action) => {
                state.isLoading = false;
                state.conversations = action.payload;
            })
            .addCase(fetchConversations.rejected, (state, action) => {
                state.isLoading = false;
                state.error = action.payload;
            });
    }
})

export const { getConversations } = chatSlice.actions;
export default chatSlice.reducer;
export { fetchConversations };
