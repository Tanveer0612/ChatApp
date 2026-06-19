import React, { Suspense } from 'react'
import VerifyOtp from '@/src/components/VerifyOtp'
import Loading from '@/src/components/Loading'
const VerifyPage = () => {
  return (
    <Suspense fallback={<Loading/>}>
      <VerifyOtp/>
    </Suspense>
  )
}

export default VerifyPage
