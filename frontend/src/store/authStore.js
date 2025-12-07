import { create } from 'zustand';

const useAuthStore = create((set, get) => {
  // Initialize from localStorage if available
  let initialState = {
    user: null,
    token: null,
    isAuthenticated: false,
  };

  if (typeof window !== 'undefined') {
    try {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      
      if (storedToken && storedUser) {
        initialState = {
          user: JSON.parse(storedUser),
          token: storedToken,
          isAuthenticated: true,
        };
      }
    } catch (e) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  }

  return {
    ...initialState,

    setAuth: (user, token) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(user));
      }
      set({ user, token, isAuthenticated: !!token });
    },

    logout: () => {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
      set({ user: null, token: null, isAuthenticated: false });
    },

    setUser: (user) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(user));
      }
      set({ user });
    },
  };
});

export default useAuthStore;

