import React, { useEffect } from 'react';
import { Form, useActionData, useNavigation, useNavigate } from 'react-router';
import { IoMdCheckmarkCircle } from 'react-icons/io';
import { useDispatch } from 'react-redux';
import { login } from '../../../redux/slices/AuthSlice';

export default function SignInPage() {
    const navigate = useNavigate();
    const actionData = useActionData();
    const navigation = useNavigation();
    const dispatch = useDispatch();

    const { emailError, passwordError, responseError, success, formData, user } = actionData || {};
    if (user) {
        dispatch(login(user));
    }

    const isSubmitting = navigation.state === 'submitting';

    useEffect(() => {
        if (success) {
            const timer = setTimeout(() => {
                navigate('/');
            }, 1500);
            return () => clearTimeout(timer);
        }
    }, [success, navigate]);

    return (
        <div className="relative min-h-screen w-full flex items-center justify-center bg-gray-50 px-12 py-8">

            {success && (
                <div className='fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50'>
                    <div className='bg-white rounded-2xl p-8 mx-4 max-w-md w-full shadow-2xl border border-gray-200'>
                        <div className='text-center'>
                            <IoMdCheckmarkCircle className='text-6xl text-green-500 mx-auto mb-4' />
                            <h3 className='text-xl font-bold text-gray-900 mb-2'>
                                Welcome Back{user?.name ? `, ${user.name}` : ''}!
                            </h3>
                            <p className='text-gray-600 mb-6'>
                                Successfully signed in. Redirecting to dashboard...
                            </p>
                        </div>
                    </div>
                </div>
            )}
            <div className='flex flex-col bg-white border border-gray-200 w-full max-w-md rounded-2xl px-8 py-12 gap-6 shadow-lg'>
                <div className='flex flex-col items-center justify-center gap-2'>
                    <h1 className='text-3xl font-bold text-gray-900'>Log In</h1>
                    <p className='text-gray-500 text-center'>
                        Log in to your account to get started
                    </p>
                </div>
                <Form action='/signin' method='post' replace={true} className='flex flex-col gap-4 w-full'>
                    <div className='flex flex-col gap-2'>
                        <label htmlFor="email" className='text-sm font-medium text-gray-700'>
                            Email Address
                        </label>
                        <input
                            type="email"
                            name="email"
                            id="email"
                            placeholder='Enter your email address'
                            defaultValue={formData?.email || ''}
                            required
                            className='w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200'
                        />
                        {emailError && (
                            <p className='text-red-600 text-sm'>{emailError}</p>
                        )}
                    </div>

                    <div className='flex flex-col gap-2'>
                        <label htmlFor="password" className='text-sm font-medium text-gray-700'>
                            Password
                        </label>
                        <input
                            type="password"
                            name="password"
                            id="password"
                            placeholder='Enter your password'
                            required
                            className='w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200'
                        />
                        {passwordError && (
                            <p className='text-red-600 text-sm'>{passwordError}</p>
                        )}
                    </div>

                    {responseError && (
                        <div className='p-3 rounded-lg bg-red-50 border border-red-200'>
                            <p className='text-red-700 text-sm'>{responseError}</p>
                        </div>
                    )}

                    <button
                        type='submit'
                        disabled={isSubmitting}
                        className={`w-full font-semibold py-3 px-4 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 mt-4 ${isSubmitting
                            ? 'bg-gray-400 cursor-not-allowed text-gray-200'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg'
                            }`}
                    >
                        {isSubmitting ? (
                            <div className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                Signing In...
                            </div>
                        ) : (
                            'Sign In'
                        )}
                    </button>
                </Form>

                <div className='text-center'>
                    <p className='text-gray-600 text-sm'>
                        Don't have an account?{' '}
                        <button
                            onClick={() => navigate('/signup')}
                            className='text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200 underline'
                        >
                            Sign Up
                        </button>
                    </p>
                </div>
            </div>
        </div>
    )
}