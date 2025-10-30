import React, { useEffect, useRef } from 'react';
import { Form, useActionData, useNavigation, useNavigate } from 'react-router';
import { IoMdCheckmarkCircle } from 'react-icons/io';

export default function SignUpPage() {
    const actionData = useActionData();
    const navigation = useNavigation();
    const navigate = useNavigate();
    const formRef = useRef(null);
    const { nameError, emailError, passwordError, responseError, success, formData } = actionData || {};
    const isSubmitting = navigation.state === 'submitting';

    useEffect(() => {
        if (success) {
            const timer = setTimeout(() => {
                navigate('/signin');
            }, 2000);
            return () => clearTimeout(timer);
        }
    }, [success, navigate]);


    useEffect(() => {
        if (success && formRef.current) {
            formRef.current.reset();
        }
    }, [success]);

    return (
        <div className="relative min-h-screen w-full flex items-center justify-center bg-gray-50 px-12 py-8">
            {success && (
                <div className='fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50'>
                    <div className='bg-white rounded-2xl p-8 mx-4 max-w-md w-full shadow-2xl border border-gray-200'>
                        <div className='text-center'>
                            <IoMdCheckmarkCircle className='text-6xl text-green-500 mx-auto mb-4' />
                            <h3 className='text-xl font-bold text-gray-900 mb-2'>
                                Account Created Successfully!
                            </h3>
                            <p className='text-gray-600 mb-6'>
                                Redirecting you to sign in page...
                            </p>
                            <div className='flex items-center justify-center gap-4'>
                                <button
                                    type="button"
                                    onClick={() => navigate('/signin')}
                                    className='bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-6 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg'
                                >
                                    Sign In Now
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <div className='flex h-full flex-col bg-white border border-gray-200 rounded-2xl w-full max-w-md px-8 py-12 gap-6 shadow-lg'>
                <div className='flex flex-col items-center justify-center gap-2'>
                    <h1 className='text-3xl font-bold text-gray-900'>Sign Up</h1>
                    <p className='text-gray-500 text-center'>
                        Create your account to get started
                    </p>
                </div>
                <Form ref={formRef} action="/signup" method="post" className='flex flex-col gap-4 w-full'>
                    <div className='flex flex-col gap-2'>
                        <label htmlFor="name" className='text-sm font-medium text-gray-700'>
                            Full Name
                        </label>
                        <input
                            type="text"
                            name="name"
                            id="name"
                            placeholder='Enter your full name'
                            defaultValue={formData?.name || ''}
                            required
                            className='w-full px-4 py-3 rounded-lg border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200'
                        />
                        {nameError && (
                            <p className='text-red-600 text-sm'>{nameError}</p>
                        )}
                    </div>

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
                            placeholder='Create a strong password'
                            required
                            minLength={8}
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
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full font-semibold py-3 px-4 rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 mt-4 ${isSubmitting
                            ? 'bg-gray-400 cursor-not-allowed text-gray-200'
                            : 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg'
                            }`}
                    >
                        {isSubmitting ? (
                            <div className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                Creating Account...
                            </div>
                        ) : (
                            'Sign Up'
                        )}
                    </button>
                </Form>

                <div className='text-center'>
                    <p className='text-gray-600 text-sm'>
                        Already have an account?{' '}
                        <a href="/signin" className='text-blue-600 hover:text-blue-700 font-medium transition-colors duration-200 underline'>
                            Sign In
                        </a>
                    </p>
                </div>
            </div>
        </div>
    )
}