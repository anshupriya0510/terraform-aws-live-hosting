Gaming Website— AWS EC2 Hosting with Terraform
A small Infrastructure as Code (IaC) project that uses Terraform to provision an AWS EC2 instance and host the Space Defender browser game on a public IP address.

The project demonstrates how to create and replace cloud infrastructure with Terraform, retrieve deployment details through Terraform outputs, and access a web application running on an EC2 instance.
Project overview
The deployed application is a browser-based space shooter. The game screen includes:
- Score, wave, and best-score indicators
- A player spaceship and enemy targets
- Hull/health indicator
- Left and right movement controls
- A fire/shoot control
- Keyboard controls shown below the game
The application was accessible in a browser using the EC2 public IP address:
http://3.110.223.104
Note: This is the public IP shown in the deployment screenshots. EC2 public IP addresses can change when an instance is replaced or recreated. Use the current website_url Terraform output rather than relying on this example IP.

Technology used
- Terraform — infrastructure provisioning and lifecycle management
- Amazon Web Services (AWS) — cloud platform
- Amazon EC2 — virtual machine hosting the application
- AWS IAM — deployment identity used by Terraform
- HTML/CSS/JavaScript (or the application's existing frontend stack) — browser game
The screenshots show an IAM user named terraform-deployment-user and an EC2 instance using the t4g.micro instance type. Confirm the actual Terraform configuration before assuming these are fixed project settings.
Deployment evidence
The captured Terraform run shows that an existing EC2 instance was destroyed and a replacement was created successfully:
Apply complete! Resources: 1 added, 0 changed, 1 destroyed.
The run returned these outputs:
instance_id = "i-05444d62f17a223f0"
public_ip   = "3.110.223.104"
website_url = "http://3.110.223.104"
The AWS console screenshots also show the terraform-deployment-user IAM user and the Space Defender EC2 instances. The instance list includes terminated Space Defender instances, consistent with the replacement shown in the Terraform output.
Prerequisites
Before deploying, make sure you have:
1. An AWS account.
2. Terraform installed on your computer.
3. AWS CLI installed (recommended).
4. AWS credentials configured for the IAM identity used by Terraform.
5. The project source code and Terraform configuration files.
6. Network access to AWS.
Check the installations:
terraform version
aws --version
Configure credentials using a method appropriate for your environment. For example, with the AWS CLI:
aws configure
Use an IAM identity with only the permissions required by the Terraform configuration. Do not use AWS root-account credentials for routine deployments.
Getting started
1. Clone the repository
Replace the placeholder below with the actual repository URL:
git clone <your-repository-url>
cd <repository-folder>
2. Review the Terraform configuration
Inspect the .tf files before running Terraform. Check:
- AWS provider and region
- EC2 AMI and instance type
- Key pair and SSH settings, if used
- Security group ingress and egress rules
- User data or provisioning steps used to install/start the web server
- Application files and deployment paths
- Terraform outputs
The screenshots do not show the complete Terraform configuration, so the exact region, AMI, networking setup, web server, and application installation process should be confirmed from the source files.
3. Initialize Terraform
Run this command from the directory containing the Terraform configuration:
terraform init
4. Validate the configuration
terraform fmt -check
terraform validate
5. Preview the infrastructure changes
terraform plan
Review the plan carefully. Terraform may create, update, or destroy resources depending on the configuration and the current state.
6. Deploy the infrastructure
terraform apply
Review the proposed changes and type yes when Terraform asks for approval.
7. Get the deployment details
terraform output
To retrieve individual values:
terraform output instance_id
terraform output public_ip
terraform output website_url
Open the website_url output in a browser to access the deployed game. If the page does not load, check the EC2 instance state, security group rules, and web server/application startup logs.
Useful Terraform commands
Command	Purpose
terraform init	Initializes the working directory and downloads providers
terraform fmt	Formats Terraform files
terraform validate	Checks configuration syntax and consistency
terraform plan	Previews proposed infrastructure changes
terraform apply	Applies the proposed infrastructure changes
terraform output	Displays deployment outputs
terraform show	Displays the current state or a saved plan
terraform state list	Lists resources tracked in Terraform state
terraform destroy	Destroys resources managed by the current Terraform configuration


Updating or recreating the EC2 instance
The recorded deployment replaced an existing instance. Terraform reported one resource added and one destroyed. This can happen when a change requires resource replacement.

Before applying changes:
terraform plan
Check the plan for any resources marked for destruction or replacement. Only proceed if those changes are expected.
Cleaning up AWS resources
To avoid ongoing AWS charges when the application is no longer needed, destroy the resources managed by this Terraform configuration:
terraform destroy
Read the proposed actions carefully and type yes only if you intend to remove those resources.

Important: terraform destroy can permanently remove infrastructure and data. Back up anything important first. It only manages resources tracked by the relevant Terraform state; check that you are in the correct project directory and using the correct workspace/account.
Security and cost notes
- Never commit AWS access keys, secret keys, private keys, passwords, or Terraform state files to a public repository.
- Add sensitive local files such as terraform.tfstate, terraform.tfstate.backup, .terraform/, and secret variable files to .gitignore.
- Do not expose SSH (port 22) or other management ports to the entire internet unless absolutely necessary. Restrict access to trusted IP addresses.
- Allow only the web ports the application needs (commonly HTTP 80 and/or HTTPS 443).
- Use HTTPS for a public-facing production deployment.
- A running EC2 instance, storage, public IPv4 address, and other AWS resources may incur charges. Check the AWS billing dashboard and remove resources you no longer need.
- Keep Terraform state secure. For team use, consider a remote backend with encryption, access controls, and state locking.
Suggested repository structure
The exact structure depends on the files in your repository. A typical layout could look like this:
terraform-aws-live-hosting/
├── main.tf
├── provider.tf
├── variables.tf
├── outputs.tf
├── terraform.tfvars.example
├── .gitignore
├── README.md
└── app/
    ├── index.html
    ├── style.css
    └── script.js
Do not create or rename files solely to match this example; update this section to reflect the actual repository.
Future improvements
- Add a custom domain and HTTPS certificate.
- Use a remote Terraform backend for shared state.
- Move reusable configuration into Terraform variables.
- Add automated deployment through a CI/CD workflow.
- Add monitoring, logging, and health checks.
- Document the exact AMI, region, instance type, ports, and application startup process.
Author
  Anshu Priya
Project: Space Defender — AWS live hosting with Terraform
Purpose: Practice Infrastructure as Code and deploy a browser game to AWS EC2.


<img width="2055" height="2530" alt="image" src="https://github.com/user-attachments/assets/6f15ee06-b713-42c2-a9b7-3e4c9b86922d" />
Workflow explanation
Your project follows these steps:
1. Developer: Maintains Terraform configuration and game files.
2. Terraform Init: Initializes Terraform and downloads providers.
3. AWS IAM: Authenticates Terraform with AWS credentials.
4. Terraform Validate & Plan: Checks configuration and previews changes.
5. Terraform Apply: Applies infrastructure changes.
6. AWS EC2: Creates or replaces the EC2 instance.
7. Application Hosting: Space Defender runs on the EC2 instance.
8. Terraform Output: Retrieves instance ID, public IP and website URL.
9. Browser: Accesses the Space Defender game using the public IP.
<img width="1890" height="750" alt="Screenshot 2026-12-01 032138" src="https://github.com/user-attachments/assets/956ebf81-28c6-44ed-8259-51d89cc6239b" />
<img width="1142" height="462" alt="Screenshot 2026-12-01 033039" src="https://github.com/user-attachments/assets/9001ac3e-f5b4-41f7-91ce-a7d2536d1343" />
<img width="1057" height="575" alt="Screenshot 2026-12-01 032002" src="https://github.com/user-attachments/assets/c9fcc01b-8e9d-4585-8de2-096485224f33" />
<img width="1888" height="955" alt="Screenshot 2026-12-01 031928" src="https://github.com/user-attachments/assets/f366c1c6-c4e2-4aab-bd87-647a13c6b2b3" />







