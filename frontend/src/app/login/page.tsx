"use client";
import Loading from "@/src/components/Loading";
import { useAppData, user_service } from "@/src/contexts/AppContext";
import axios from "axios";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import { redirect, useRouter } from "next/navigation";
import React, { useState } from "react";
import toast from "react-hot-toast";

const LoginPage = () => {
    const [email, setEmail] = useState<string>("");
    const [loading, setLoading] = useState<boolean>(false);
    const router = useRouter();

    const { isAuth, loading: userLoading } = useAppData();

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        setLoading(true);

        try {
            const { data } = await axios.post(
                `${user_service}/api/v1/user/login`,
                { email },
                // {withCredentials: true}
            )
            toast.success(data.message);
            console.log("DATA:", data)

            router.push(`/verify?email=${email}`)
        } catch (error: any) {
            toast.error("Something went wrong")
        } finally {
            setLoading(false);
        }
    }

    if(userLoading) return <Loading/>
    if(isAuth) return redirect("/chat")
    return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="bg-gray-800 border border-gray-700 rounded-lg p-8">
                    <div className="text-center mb-8">
                        <div className="mx-auto w-20 h-20 bg-blue-600 rounded-lg flex items-center justify-center mb-6">
                            <Mail size={40} className="text-white" />
                        </div>
                        <h1 className="text-4xl font-bold text-white mb-3">
                            Welcome To ChatApp
                        </h1>
                        <p className="text-lg text-gray-300">
                            Enter your email to continue your journey
                        </p>
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label
                                htmlFor="email"
                                className="block text-sm font-medium text-gray-300 mb-2"
                            >
                                {/* Email Address */}
                            </label>
                            <input
                                type="email"
                                id="email"
                                className="w-full px-4 py-4 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 mb-4 text-center"
                                placeholder="Enter Your Email Address"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                            <button
                                type="submit"
                                className="w-full bg-blue-600 text-white py-4 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                disabled={loading}
                            >
                                {
                                    loading ?
                                        (
                                            <div className="w-full flex items-center justify-center gap-2 mx-auto">
                                                <Loader2 className="h-5 w-5"/>
                                                Sending Otp to your mail...
                                            </div>
                                        )
                                        :
                                        (
                                            <div className="w-full flex items-center justify-center gap-2 mx-auto">
                                                <span>Send Verification Code</span>
                                                <ArrowRight className="h-5 w-5" />
                                            </div>
                                        )
                                }

                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;
