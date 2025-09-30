import React from "react";
import { NavLink } from "react-router-dom";

export default function NavCard({ title, icon: Icon, path }) {
    return (
        <NavLink
            to={path}
            className={({ isActive }) =>
                `group flex items-center justify-start cursor-pointer gap-3 p-3 rounded-lg w-full transition-all duration-200 hover:bg-gray-100 dark:hover:bg-gray-700 ${isActive
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg transform scale-[1.02]'
                    : 'hover:shadow-md'
                }`
            }
            title={title}
        >
            {({ isActive }) => (
                <>
                    <Icon className={`flex-shrink-0 text-lg transition-colors duration-200 ${isActive
                        ? 'text-white'
                        : 'text-gray-600 dark:text-gray-300 group-hover:text-blue-500'
                        }`} />
                    <span className={`text-sm font-medium truncate transition-colors duration-200 ${isActive
                        ? 'text-white'
                        : 'text-gray-700 dark:text-gray-200 group-hover:text-gray-900 dark:group-hover:text-white'
                        }`}>
                        {title}
                    </span>
                </>
            )}
        </NavLink>
    )
}