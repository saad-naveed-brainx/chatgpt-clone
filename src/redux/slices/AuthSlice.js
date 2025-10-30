import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../api/client";



export const fetchUser = createAsyncThunk('auth/fetchUser', async (_, { rejectWithValue }) => {
    try {
        console.log("fetching user")
        const response = await api.get('/auth/me');
        console.log("response in redix fetchUser", response)
        return response;
    } catch (error) {
        return rejectWithValue(error.message || 'Failed to fetch user');
    }
})

const initialState = {
    user: {
        id: '',
        name: '',
        email: '',
    },
    isLoggedIn: false,
    isLoading: false,
}

const authSlice = createSlice({
    name: 'authSlice',
    initialState,
    reducers: {
        login: (state, action) => {
            state.user = action.payload;
            state.isLoggedIn = true;
        },
        logout: (state) => {
            state.user = {
                id: '',
                name: '',
                email: '',
            };
            state.isLoggedIn = false;
        }
    },
    extraReducers: (builder) => {
        builder
            .addCase(fetchUser.fulfilled, (state, action) => {
                state.user.id = action.payload.user._id || action.payload.user.id || ''
                state.user.name = action.payload.user.name
                state.user.email = action.payload.user.email
                state.isLoggedIn = true;
                state.isLoading = false;

            })
            .addCase(fetchUser.pending, (state) => {
                state.isLoading = true;
            })
            .addCase(fetchUser.rejected, (state, action) => {

                state.isLoggedIn = false;
                state.isLoading = false;
            });
    }
})

const { login, logout } = authSlice.actions;

export { login, logout };
export default authSlice.reducer;