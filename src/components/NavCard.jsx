import React from "react";
import { NavLink } from "react-router-dom";

export default function NavCard({ title, icon: Icon, path }) {
    return (
        <NavLink
            to={path}
            className={({ isActive }) =>
                `group flex items-center justify-start cursor-pointer gap-3 p-3 rounded-lg w-full transition-all duration-200 ${isActive
                    ? 'bg-white text-black shadow-md'
                    : 'text-gray-300 hover:bg-gray-800'
                }`
            }
            title={title}
        >
            {({ isActive }) => (
                <>
                    <Icon className={`flex-shrink-0 text-lg transition-colors duration-200 ${isActive
                        ? 'text-black'
                        : 'text-gray-300 group-hover:text-white'
                        }`} />
                    <span className={`text-sm font-medium truncate transition-colors duration-200 ${isActive
                        ? 'text-black'
                        : 'text-gray-300 group-hover:text-white'
                        }`}>
                        {title}
                    </span>
                </>
            )}
        </NavLink>
    )
}
