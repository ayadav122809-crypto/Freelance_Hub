import { useNavigate, NavLink } from "react-router-dom"

export default function ProjectCard3({ freelancerName, category, ratings, description, skills, location, experience, budget, isActive, id }) {

    const navigate = useNavigate();

    return (
        <div className="freelancer-card">

            <div className="freelancer-top">

                <div className="freelancer-avatar avatar-one">
                    {/* RS */}
                    {freelancerName
                        ? freelancerName
                            .trim()
                            .split(/\s+/)
                            .slice(0, 2)
                            .map(name => name[0])
                            .join("")
                            .toUpperCase()
                        : "?"}

                </div>

                <div className="freelancer-main">

                    <div className="name-row">

                        <h3>
                            {/* Rahul Sharma */}
                            {freelancerName}
                        </h3>

                        <i className="fa-solid fa-circle-check verified"></i>

                    </div>

                    <p className="role">
                        {/* Full Stack Developer */}
                        {category}
                    </p>

                    <div className="rating">

                        <i className="fa-solid fa-star"></i>

                        <strong>4.9</strong>

                        <span>(38 reviews)</span>

                    </div>

                </div>

            </div>


            <p className="description">
                {/* Full Stack Developer specializing in modern web applications,
                    MERN stack development and scalable digital solutions. */}
                {/* {description || "No description provided"} */}
            </p>


            <div className="skills">

                {/* <span>React.js</span>
                    <span>Node.js</span>
                    <span>MongoDB</span>
                    <span>JavaScript</span> */}

                {skills}

            </div>


            <div className="freelancer-info">

                <div>

                    {/* <i class="fa-solid fa-location-dot"></i> */}

                    {/* Gujarat, India */}
                    {/* {location} */}

                </div>

                <div>

                    {/* <i class="fa-solid fa-briefcase"></i> */}

                    {/* 5+ Years */}
                    {/* {experience} */}

                </div>

            </div>


            <div className="card-bottom">

                <div className="rate">

                    <strong>
                        {/* ₹45,000 */}
                        {/* ₹{budget} */}
                    </strong>

                    {/* <span>Fixed Budget</span> */}

                </div>

                <span className="available">
                    {/* Available */}

                </span>

            </div>


            <div className="card-actions">

                <NavLink to={`/app/clientfreelancerprofile/${id}`} className="view-btn">
                    View Profile
                </NavLink>

                <NavLink className="hire-btn">
                    Hire Freelancer
                </NavLink>

            </div>

        </div>
    )
}