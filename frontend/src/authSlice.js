






  
  
  


import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import axiosClient from './utils/axiosClient';


export const registerUser = createAsyncThunk(
  'auth/register',
  async (userData, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/auth/register', userData);
      return response.data.user;
    } catch (error) {
      return rejectWithValue({ message: typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message || error.message });
    }
  }
);

export const loginUser = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/auth/login', credentials);
      return response.data.user;
    } catch (error) {
      return rejectWithValue({ message: typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message || error.message });
    }
  }
);

const signInWith = (name, path) => createAsyncThunk(name, async (body, { rejectWithValue }) => {
  try { return (await axiosClient.post(path, body)).data.user; }
  catch (error) { return rejectWithValue({ message: error.response?.data?.message || 'Could not sign in. Please retry.' }); }
});
export const googleLogin = signInWith('auth/google', '/auth/google');
export const finishReset = signInWith('auth/reset', '/auth/reset-password');

export const checkAuth = createAsyncThunk(
  'auth/check',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosClient.get('/auth/check');
      return data.user;
    } catch (error) {
      return rejectWithValue({ message: typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message || error.message });
    }
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logout',
  async (_, { rejectWithValue }) => {
    try {
      await axiosClient.post('/auth/logout');
      return null;
    } catch (error) {
      return rejectWithValue({ message: typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message || error.message });
    }
  }
);


export const changePassword = createAsyncThunk(
  'auth/changePassword',
  async (data, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post('/user/change-password', data);
      return res.data;
    } catch (error) {
      return rejectWithValue({ message: typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message || error.message });
    }
  }
);

export const uploadProfileImage = createAsyncThunk(
  'auth/uploadProfileImage',
  async (formData, { rejectWithValue }) => {
    try {
      const res = await axiosClient.post('/user/upload-profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return res.data;
    } catch (error) {
      return rejectWithValue({ message: typeof error.response?.data === 'string' ? error.response.data : error.response?.data?.message || error.message });
    }
  }
);


const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isAuthenticated: false,
    loading: false,
    initialized: false,
    error: null
  },
  reducers: { clearAuthError: state => { state.error = null; } },

  extraReducers: (builder) => {
    for (const thunk of [googleLogin, finishReset]) builder
      .addCase(thunk.pending, state => { state.loading = true; state.error = null; })
      .addCase(thunk.fulfilled, (state, action) => { state.loading = false; state.isAuthenticated = true; state.user = action.payload; })
      .addCase(thunk.rejected, (state, action) => { state.loading = false; state.error = action.payload?.message || 'Could not sign in.'; });
    builder

      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = !!action.payload;
        state.user = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Register failed';
        state.isAuthenticated = false;
        state.user = null;
      })

      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = !!action.payload;
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Login failed';
        state.isAuthenticated = false;
        state.user = null;
      })

      // The check runs in the background on public pages. It must not lock the
      // login form, or overwrite a login that finished while it was waiting.
      .addCase(checkAuth.fulfilled, (state, action) => {
        state.initialized = true;
        if (state.isAuthenticated) return;
        state.isAuthenticated = !!action.payload;
        state.user = action.payload || null;
      })
      .addCase(checkAuth.rejected, (state) => {
        state.initialized = true;
      })

      .addCase(logoutUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Logout failed';
        state.isAuthenticated = false;
        state.user = null;
      })

      .addCase(changePassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Password change failed';
      })

      .addCase(uploadProfileImage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadProfileImage.fulfilled, (state, action) => {
        state.loading = false;
        if (state.user) {
          state.user.profileImage = action.payload.imageUrl;
        }
      })
      .addCase(uploadProfileImage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || 'Image upload failed';
      });
  }
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
