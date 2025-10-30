import React, { useState, useRef } from 'react'
import { IoSend, IoAttach, IoClose, IoDocument, IoImage } from 'react-icons/io5'
import { useSelector, useDispatch } from "react-redux";
import { api } from '../../api/client'
import { useNavigate } from 'react-router-dom'
import { fetchConversations } from '../../redux/slices/ChatSlice'

export default function NewChat() {
    const [Prompt, setPrompt] = useState('')
    const [attachedFiles, setAttachedFiles] = useState([])
    const fileInputRef = useRef(null)
    const user = useSelector((state) => state.auth.user)
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const handleSend = async () => {
        if (Prompt.trim() || attachedFiles.length > 0) {
            console.log('Sending Prompt:', Prompt)
            try {
                const response = await api.post('/c/new-conversation', {
                    Prompt
                })
                console.log('Response:', response.messages[0].content)
                if (response.success) {
                    navigate(`/c/${response.conversationId}`, {
                        replace: true,
                        state: {
                            initialMessage: response.messages,
                        }
                    })
                    await dispatch(fetchConversations()).unwrap()
                }
            } catch (error) {
                console.error('Error sending Prompt:', error)
            } finally {
                setPrompt('')
                setAttachedFiles([])
            }
        }
    }

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const handleFileSelect = (e) => {
        const files = Array.from(e.target.files)
        const validFiles = files.filter(file => {
            const isImage = file.type.startsWith('image/')
            const isPDF = file.type === 'application/pdf'
            return isImage || isPDF
        })

        setAttachedFiles(prev => [...prev, ...validFiles])
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    const removeFile = (index) => {
        setAttachedFiles(prev => prev.filter((_, i) => i !== index))
    }

    const getFileIcon = (file) => {
        if (file.type.startsWith('image/')) {
            return <IoImage className="text-black" />
        }
        return <IoDocument className="text-black" />
    }

    return (
        <div className='flex flex-col items-center justify-center h-full relative px-4 bg-gray-50'>
            <div className="mb-8">
                <h1 className='text-3xl font-bold text-center bg-clip-text text-transparent bg-black'>
                    Hi{user.name ? `, ${user.name}.` : ''} Ready to dive in?
                </h1>
                <p className="text-center text-gray-500 mt-2">Ask me anything you'd like to know</p>
            </div>
            <div className='w-full max-w-4xl absolute bottom-8'>
                {attachedFiles.length > 0 && (
                    <div className='mb-4 flex flex-wrap gap-2'>
                        {attachedFiles.map((file, index) => (
                            <div key={index} className='flex items-center gap-2 bg-white border border-gray-300 px-3 py-2 rounded-lg shadow-sm hover:shadow-md transition-shadow'>
                                {getFileIcon(file)}
                                <span className='text-sm text-gray-700 truncate max-w-32 font-medium'>
                                    {file.name}
                                </span>
                                <button
                                    onClick={() => removeFile(index)}
                                    className='text-gray-400 hover:text-red-500 transition-colors'
                                >
                                    <IoClose size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}

                <div className='relative flex items-center gap-2 bg-white border border-gray-300 rounded-2xl shadow-lg hover:shadow-xl transition-shadow'>

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className='flex-shrink-0 p-3 text-gray-500 hover:text-blue-600 transition-colors'
                        title="Attach image or PDF"
                    >
                        <IoAttach size={20} />
                    </button>

                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,.pdf"
                        onChange={handleFileSelect}
                        className='hidden'
                    />

                    <textarea
                        value={Prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder='Ask anything...'
                        rows={1}
                        className='flex-1 resize-none border-none outline-none bg-transparent px-2 py-3 text-gray-800 placeholder-gray-400 text-base max-h-32 overflow-y-auto'
                        style={{
                            minHeight: '24px',
                            height: 'auto'
                        }}
                        onInput={(e) => {
                            e.target.style.height = 'auto'
                            e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px'
                        }}
                    />

                    <button
                        onClick={handleSend}
                        disabled={!Prompt.trim() && attachedFiles.length === 0}
                        className={`flex-shrink-0 p-3 rounded-xl transition-all duration-200 flex items-center justify-center mr-1 ${Prompt.trim() || attachedFiles.length > 0
                            ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-md hover:shadow-lg scale-100 hover:scale-105'
                            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                            }`}
                        title="Send Prompt"
                    >
                        <IoSend size={20} />
                    </button>
                </div>

                <p className='text-xs text-gray-500 mt-2 text-center'>
                    Supports images (PNG, JPG, GIF, etc.) and PDF files
                </p>
            </div>
        </div>
    )
}
