import type {Metadata} from 'next';
import AdminPortal from '../../components/admin-portal';
export const metadata:Metadata={title:'Admin Portal',robots:{index:false,follow:false}};
export default function Page(){return <AdminPortal/>;}

