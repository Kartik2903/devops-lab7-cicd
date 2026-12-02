pipeline {
    agent any

    environment {
        IMAGE_NAME = 'sprintboard'
        CONTAINER_NAME = 'sprintboard-prod'
        HOST_PORT = '3080'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install & Test') {
            steps {
                sh 'node --version'
                sh 'npm install'
                sh 'npm test'
            }
        }

        stage('Build Docker Image') {
            steps {
                sh "docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} -t ${IMAGE_NAME}:latest ."
            }
        }

        stage('Deploy Container') {
            steps {
                sh """
                    docker stop ${CONTAINER_NAME} || true
                    docker rm ${CONTAINER_NAME} || true
                    docker run -d --name ${CONTAINER_NAME} -p ${HOST_PORT}:3000 --restart unless-stopped ${IMAGE_NAME}:latest
                """
            }
        }

        stage('Verify Deployment') {
            steps {
                sh "sleep 3 && curl -f http://localhost:${HOST_PORT}/api/health"
            }
        }
    }

    post {
        success {
            echo "SprintBoard build #${BUILD_NUMBER} deployed successfully on port ${HOST_PORT}."
        }
        failure {
            echo "Pipeline failed on build #${BUILD_NUMBER}."
        }
    }
}
