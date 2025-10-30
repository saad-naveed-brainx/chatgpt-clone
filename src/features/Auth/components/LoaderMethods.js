import { api } from '../../../api/client'
import { redirect } from 'react-router'
import { store } from '../../../redux/store'
import { fetchUser } from '../../../redux/slices/AuthSlice'

export const isLoggedInLoader = async () => {
    try {
        await store.dispatch(fetchUser()).unwrap()
        const isLoggedIn = store.getState().auth.isLoggedIn
        console.log("isLoggedIn", isLoggedIn)
        if (isLoggedIn) {
            return redirect('/')
        }
        return redirect('/signin')
    } catch (error) {
        return {};
    }
}