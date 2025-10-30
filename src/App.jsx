import { Route, createBrowserRouter, createRoutesFromElements, RouterProvider, Navigate } from 'react-router-dom'
import RootLayout from './components/layout/RootLayout'
import SignUpPage from './features/Auth/pages/SignUpPage'
import SignInPage from './features/Auth/pages/SignInPage'
import { signUpAction } from './features/Auth/components/ActionMethods'
import { signInAction } from './features/Auth/components/ActionMethods'
import { isLoggedInLoader } from './features/Auth/components/LoaderMethods'
import NewChat from './features/Chat/NewChat'
import ConversationPage from './features/Chat/ConversationPage'
import { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { fetchUser } from './redux/slices/AuthSlice'


function ProtectedRoute({ children }) {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  if (!isLoggedIn) {
    return <Navigate to="/signin" replace />;
  }

  return children;
}

function App() {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        await dispatch(fetchUser()).unwrap();
      } catch (error) {
        console.log("Not authenticated");
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, [dispatch]);
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    );
  }

  const router = createBrowserRouter(
    createRoutesFromElements(
      <>
        <Route path='/' element={<RootLayout />}>
          <Route index element={<ProtectedRoute><NewChat /></ProtectedRoute>} />
          <Route path="c/:conversationId" element={<ProtectedRoute><ConversationPage /></ProtectedRoute>} />
          <Route path='*' element={<h1 className='text-3xl font-bold underline bg-red-200'>404 Page Not Found</h1>} />
        </Route>
        <Route path='signup' element={<SignUpPage />} action={signUpAction} loader={isLoggedInLoader} />
        <Route path='signin' element={<SignInPage />} action={signInAction} loader={isLoggedInLoader} />
      </>
    )
  )
  return (
    <>
      <RouterProvider router={router} />
    </>
  )
}

export default App