import { Loader2, Paperclip, Send, X } from 'lucide-react';
import React, { useState } from 'react'

interface MessageInputProps {
    selectedUser: string | null;
    message: string;
    setMessage: (message: string) => void;
    handleMessageSend: (e: any, imageFile?: File | null) => void;
}

const MessageInput = ({ selectedUser, message, setMessage, handleMessageSend }: MessageInputProps) => {

    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isUploading, setIsUploading] = useState(false);

    const handleSubmit = async (e: any) => {
        e.preventDefault();
        if (!message.trim() && !imageFile) return;

        setIsUploading(true);

        await handleMessageSend(e, imageFile);
        setImageFile(null);
        setIsUploading(false);
    }

    if (!selectedUser) return null;
    return (
        <form onSubmit={handleSubmit} className='flex flex-col gap-2 border-t border-gray-700 pt-2'>
            {
                imageFile && <div className="relative w-fit">
                    <img
                        src={URL.createObjectURL(imageFile)}
                        alt="preview"
                        className='w-24 h-24 object-cover rounded-lg border border-gray-600'
                    />
                    <button
                        type='button'
                        className='bg-black absolute -top-2 -right-2 rounded-full p-1'
                        onClick={() => setImageFile(null)}
                    >
                        <X className='w-4 h-4 text-white' />
                    </button>

                </div>
            }

            <div className='flex items-center gap-2'>
                <label className='cursor-pointer bg-gray-700 hover:bg-gray-600 rounded-lg px-3 py-2 transition-colors'>
                    <Paperclip size={18} className='text-gray-300' />
                    <input
                        type="file"
                        className='hidden'
                        accept='image/'
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file && file.type.startsWith("image/")) {
                                setImageFile(file);
                            }
                        }}
                    />
                </label>

                <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage (e.target.value)}
                    placeholder={imageFile?"Add a caption..." :"Type a message..."}
                    className='flex-1 bg-gray-700 text-white rounded-lg px-4 py-2 outline-none placeholder-gray-400'
                />

                <button
                    type="submit"
                    disabled={isUploading || (!message.trim() && !imageFile)}
                    className='bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg px-4 py-2 text-white transition-colors flex items-center gap-1 disabled:cursor-not-allowed'
                >
                    {isUploading ? <Loader2 className='w-4 h-4 animate-spin'/> : <Send/>}
                </button>
            </div>
        </form >
    )
}

export default MessageInput
