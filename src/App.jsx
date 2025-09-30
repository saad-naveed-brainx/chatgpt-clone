import { Route, createBrowserRouter, createRoutesFromElements, RouterProvider } from 'react-router-dom'
import RootLayout from './components/layout/RootLayout'
import SignUpPage from './features/Auth/pages/SignUpPage'
import SignInPage from './features/Auth/pages/SignInPage'
import { signUpAction } from './features/Auth/components/ActionMethods'
import { signInAction } from './features/Auth/components/ActionMethods'
import { isLoggedInLoader } from './features/Auth/components/LoaderMethods'
import NewChat from './features/Chat/NewChat'
import ConversationPage from './features/Chat/ConversationPage'

function App() {
  const router = createBrowserRouter(
    createRoutesFromElements(
      <Route path='/' element={<RootLayout />}>
        <Route index element={<NewChat />} />
        <Route path="c/:conversationId" element={<ConversationPage />} />
        <Route path='signup' element={<SignUpPage />} action={signUpAction} loader={isLoggedInLoader} />
        <Route path='signin' element={<SignInPage />} action={signInAction} loader={isLoggedInLoader} />
        <Route path='*' element={<h1 className='text-3xl font-bold underline bg-red-200'>404 Page Not Found</h1>} />
      </Route>
    )
  )

  return (
    <>
      <RouterProvider router={router} />
    </>
  )
}

export default App
